from django.test import SimpleTestCase, TestCase

from meu_site import views


class PageTests(TestCase):
    def test_home_page_redirects_to_login(self):
        response = self.client.get('/')

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, '/html/login/login.html')

    def test_site_pages_render(self):
        pages = (
            '/html/login/login.html',
            '/html/area_de_estudo/campanha.html',
            '/html/area_de_estudo/disciplinas.html',
            '/html/area_de_estudo/exercicios.html',
            '/html/area_de_estudo/teste.html',
            '/html/menu_html/avatar.html',
            '/html/menu_html/dashboard.html',
            '/html/menu_html/definicoes.html',
            '/html/menu_html/jornada.html',
            '/html/menu_html/loja.html',
            '/html/menu_html/missoes.html',
            '/html/menu_html/pvp.html',
            '/html/menu_html/ranking.html',
            '/html/menu_html/testes.html',
        )

        for page in pages:
            with self.subTest(page=page):
                self.assertEqual(self.client.get(page).status_code, 200)

    def test_page_uses_app_static_files(self):
        response = self.client.get('/html/login/login.html')

        self.assertContains(response, '/static/meu_site/css/principal.css')
        self.assertContains(response, '/static/meu_site/js/login/login.js')


class PvPApiTests(SimpleTestCase):
    def setUp(self):
        views._pvp_queue.clear()
        views._pvp_matches.clear()

    def test_pvp_page_renders(self):
        response = self.client.get('/html/menu_html/pvp.html')
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, '/static/meu_site/js/menu_js/pvp.js')

    def test_two_players_match_and_first_answer_ends_round(self):
        first = self.client.post(
            '/api/pvp/join',
            {'playerId': 'player-one', 'name': 'Ana', 'discipline': 'matematica', 'elo': 1000},
            content_type='application/json',
        )
        self.assertEqual(first.status_code, 202)

        second = self.client.post(
            '/api/pvp/join',
            {'playerId': 'player-two', 'name': 'Beto', 'discipline': 'matematica', 'elo': 1050},
            content_type='application/json',
        )
        self.assertEqual(second.status_code, 201)
        match_id = second.json()['matchId']

        answer = self.client.post(
            f'/api/pvp/match/{match_id}/answer',
            {'playerId': 'player-two', 'round': 0, 'optionIndex': 1, 'timestamp': 1},
            content_type='application/json',
        )
        self.assertEqual(answer.status_code, 200)
        self.assertEqual(answer.json()['roundResult']['playerId'], 'player-two')
        self.assertTrue(answer.json()['roundResult']['correct'])
        self.assertEqual(answer.json()['scores']['player-two'], 2)

    def test_ten_rounds_finish_and_wrong_answer_cannot_drop_below_one(self):
        self.client.post(
            '/api/pvp/join',
            {'playerId': 'player-one', 'name': 'Ana', 'discipline': 'ingles', 'elo': 1000},
            content_type='application/json',
        )
        match = self.client.post(
            '/api/pvp/join',
            {'playerId': 'player-two', 'name': 'Beto', 'discipline': 'ingles', 'elo': 1000},
            content_type='application/json',
        ).json()
        match_id = match['matchId']
        correct_options = [0, 1, 2, 1, 1, 2, 0, 2, 0, 1]

        for round_index, correct_option in enumerate(correct_options):
            option = 3 if round_index == 0 else correct_option
            answer = self.client.post(
                f'/api/pvp/match/{match_id}/answer',
                {
                    'playerId': 'player-one',
                    'round': round_index,
                    'optionIndex': option,
                    'timestamp': round_index + 1,
                },
                content_type='application/json',
            )
            self.assertEqual(answer.status_code, 200)
            advance = self.client.post(
                f'/api/pvp/match/{match_id}/advance',
                {'playerId': 'player-one'},
                content_type='application/json',
            )
            self.assertEqual(advance.status_code, 200)

        final_match = self.client.get(f'/api/pvp/match/{match_id}').json()
        self.assertEqual(final_match['status'], 'finished')
        self.assertEqual(final_match['scores']['player-one'], 10)
