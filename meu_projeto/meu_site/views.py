import json
import threading
import time
import uuid

from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_http_methods


_pvp_lock = threading.Lock()
_pvp_queue = {}
_pvp_matches = {}
_PVP_CORRECT_OPTIONS = {
    'portugues': [1, 0, 1, 1, 2, 1, 1, 2, 1, 2],
    'matematica': [1, 2, 2, 3, 1, 2, 1, 2, 0, 1],
    'historia': [0, 1, 2, 0, 1, 1, 2, 2, 1, 0],
    'ingles': [0, 1, 2, 1, 1, 2, 0, 2, 0, 1],
}


def home(request):
    return render(request, 'meu_site/index.html')


def page(request, template_name):
    return render(request, template_name)


def _read_pvp_payload(request):
    try:
        payload = json.loads(request.body or '{}')
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None
    return payload if isinstance(payload, dict) else None


def _get_pvp_range(wait_seconds):
    if wait_seconds < 5:
        return 150
    if wait_seconds < 10:
        return 300
    if wait_seconds < 15:
        return 600
    return None


def _create_pvp_match(first, second, discipline):
    match_id = f'pvp-{uuid.uuid4().hex}'
    match = {
        'id': match_id,
        'discipline': discipline,
        'players': [
            {'id': first['playerId'], 'name': first['name'], 'elo': first['elo']},
            {'id': second['playerId'], 'name': second['name'], 'elo': second['elo']},
        ],
        'questionIds': list(range(10)),
        'round': 0,
        'status': 'playing',
        'scores': {first['playerId']: 1, second['playerId']: 1},
        'roundResult': None,
        'updatedAt': time.time(),
    }
    _pvp_matches[match_id] = match
    return match


@require_http_methods(['POST'])
def pvp_join(request):
    payload = _read_pvp_payload(request)
    if not payload:
        return JsonResponse({'error': 'Dados inválidos.'}, status=400)

    player_id = str(payload.get('playerId', '')).strip()
    discipline = str(payload.get('discipline', '')).strip()
    name = str(payload.get('name', 'Jogador')).strip()[:40]
    elo = payload.get('elo')
    if not player_id or discipline not in {'portugues', 'matematica', 'historia', 'ingles'}:
        return JsonResponse({'error': 'Jogador ou disciplina inválidos.'}, status=400)
    try:
        elo = max(0, int(elo))
    except (TypeError, ValueError):
        return JsonResponse({'error': 'Elo inválido.'}, status=400)

    entry = {
        'playerId': player_id,
        'name': name or 'Jogador',
        'discipline': discipline,
        'elo': elo,
        'joinedAt': time.time(),
        'matchId': None,
    }
    with _pvp_lock:
        now = time.time()
        _pvp_queue.update({
            key: value for key, value in _pvp_queue.items()
            if now - value['joinedAt'] < 30
        })
        _pvp_queue.pop(player_id, None)
        candidate = None
        for queued in _pvp_queue.values():
            if queued['playerId'] == player_id or queued['discipline'] != discipline:
                continue
            wait_seconds = now - queued['joinedAt']
            tolerance = _get_pvp_range(wait_seconds)
            if tolerance is None or abs(queued['elo'] - elo) <= tolerance:
                candidate = queued
                break

        if candidate:
            match = _create_pvp_match(entry, candidate, discipline)
            candidate['matchId'] = match['id']
            entry['matchId'] = match['id']
            _pvp_queue[player_id] = entry
            return JsonResponse({'matchId': match['id']}, status=201)

        _pvp_queue[player_id] = entry
        return JsonResponse({'matchId': None}, status=202)


@require_http_methods(['GET'])
def pvp_status(request):
    player_id = request.GET.get('playerId', '').strip()
    if not player_id:
        return JsonResponse({'error': 'Jogador inválido.'}, status=400)
    with _pvp_lock:
        entry = _pvp_queue.get(player_id)
        if entry and entry.get('matchId'):
            match = _pvp_matches.get(entry['matchId'])
            if match:
                return JsonResponse(match)
        return JsonResponse({'matchId': None}, status=202)


@require_http_methods(['POST'])
def pvp_leave(request):
    payload = _read_pvp_payload(request)
    if not payload:
        return JsonResponse({'error': 'Dados inválidos.'}, status=400)
    player_id = str(payload.get('playerId', '')).strip()
    with _pvp_lock:
        _pvp_queue.pop(player_id, None)
    return JsonResponse({'ok': True})


@require_http_methods(['GET'])
def pvp_match(request, match_id):
    with _pvp_lock:
        match = _pvp_matches.get(match_id)
    if not match:
        return JsonResponse({'error': 'Partida não encontrada.'}, status=404)
    return JsonResponse(match)


@require_http_methods(['POST'])
def pvp_answer(request, match_id):
    payload = _read_pvp_payload(request)
    if not payload:
        return JsonResponse({'error': 'Dados inválidos.'}, status=400)
    player_id = str(payload.get('playerId', '')).strip()
    try:
        round_index = int(payload.get('round'))
        option_index = int(payload.get('optionIndex'))
        timestamp = float(payload.get('timestamp'))
    except (TypeError, ValueError):
        return JsonResponse({'error': 'Resposta inválida.'}, status=400)

    with _pvp_lock:
        match = _pvp_matches.get(match_id)
        if not match:
            return JsonResponse({'error': 'Partida não encontrada.'}, status=404)
        if match['status'] != 'playing' or round_index != match['round']:
            return JsonResponse(match)
        if not any(player['id'] == player_id for player in match['players']):
            return JsonResponse({'error': 'Jogador não pertence à partida.'}, status=403)
        if match['roundResult'] is not None:
            return JsonResponse(match)

        answers = match.setdefault('answers', {}).setdefault(str(round_index), {})
        if player_id in answers:
            return JsonResponse(match)
        answers[player_id] = {'playerId': player_id, 'optionIndex': option_index, 'timestamp': timestamp}
        first_answer = sorted(
            answers.values(),
            key=lambda answer: (answer['timestamp'], answer['playerId']),
        )[0]
        correct = first_answer['optionIndex'] == _PVP_CORRECT_OPTIONS[match['discipline']][round_index]
        match['roundResult'] = {
            'playerId': first_answer['playerId'],
            'optionIndex': first_answer['optionIndex'],
            'correct': correct,
        }
        score = match['scores'][first_answer['playerId']]
        match['scores'][first_answer['playerId']] = score + 1 if correct else max(1, score - 1)
        match['updatedAt'] = time.time()
        return JsonResponse(match)


@require_http_methods(['POST'])
def pvp_advance(request, match_id):
    payload = _read_pvp_payload(request)
    if not payload:
        return JsonResponse({'error': 'Dados inválidos.'}, status=400)
    player_id = str(payload.get('playerId', '')).strip()
    with _pvp_lock:
        match = _pvp_matches.get(match_id)
        if not match:
            return JsonResponse({'error': 'Partida não encontrada.'}, status=404)
        if not any(player['id'] == player_id for player in match['players']):
            return JsonResponse({'error': 'Jogador não pertence à partida.'}, status=403)
        if match['status'] != 'playing' or match['roundResult'] is None:
            return JsonResponse(match)
        if match['round'] >= 9:
            match['status'] = 'finished'
            match['finishedAt'] = time.time()
        else:
            match['round'] += 1
        match['roundResult'] = None
        match['updatedAt'] = time.time()
        return JsonResponse(match)
