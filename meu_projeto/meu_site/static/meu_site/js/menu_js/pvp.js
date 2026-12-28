(() => {
    const sessionKey = 'study-quest-session';
    const eloPrefix = 'study-quest-pvp:elo:';
    const eloUpdatePrefix = 'study-quest-pvp:elo-updated:';
    const csrfInput = document.querySelector('[name=csrfmiddlewaretoken]');
    const csrfToken = csrfInput ? csrfInput.value : '';
    const loggedUser = JSON.parse(sessionStorage.getItem(sessionKey) || localStorage.getItem(sessionKey) || 'null');
    const userId = loggedUser && loggedUser.email ? loggedUser.email.trim().toLowerCase() : 'guest';
    const playerName = loggedUser && (loggedUser.name || loggedUser.email)
        ? (loggedUser.name || loggedUser.email.split('@')[0])
        : 'Jogador';
    let playerId = sessionStorage.getItem('study-quest-pvp-player-id');
    if (!playerId) {
        playerId = `player-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        sessionStorage.setItem('study-quest-pvp-player-id', playerId);
    }

    const disciplines = {
        portugues: {
            name: 'Português',
            icon: '📖',
            questions: [
                { text: 'Qual palavra está corretamente acentuada?', options: ['Heroico', 'Heróico', 'Heroíco', 'Héroico'], correct: 1 },
                { text: 'Qual frase usa "porque" corretamente?', options: ['Não fui porque estava cansado.', 'Não fui por que estava cansado.', 'Não fui porquê estava cansado.', 'Não fui por porque estava cansado.'], correct: 0 },
                { text: 'Qual é o plural de "cidadão"?', options: ['Cidadões', 'Cidadãos', 'Cidadães', 'Cidadõeses'], correct: 1 },
                { text: 'Em "Ela é feliz", "feliz" é:', options: ['Substantivo', 'Adjetivo', 'Advérbio', 'Verbo'], correct: 1 },
                { text: 'Qual opção apresenta um verbo?', options: ['Casa', 'Rápido', 'Correr', 'Bonito'], correct: 2 },
                { text: 'Qual é o sujeito de "Os alunos estudaram"?', options: ['Estudaram', 'Os alunos', 'Alunos estudaram', 'Os'], correct: 1 },
                { text: 'Qual palavra é oxítona?', options: ['Mesa', 'Café', 'Árvore', 'Livro'], correct: 1 },
                { text: 'Qual sinal indica uma pergunta?', options: ['Ponto final', 'Ponto de exclamação', 'Ponto de interrogação', 'Vírgula'], correct: 2 },
                { text: 'Qual é o antônimo de "alto"?', options: ['Grande', 'Baixo', 'Largo', 'Longo'], correct: 1 },
                { text: 'Qual opção está no feminino?', options: ['Professor', 'Ator', 'Autora', 'Cão'], correct: 2 }
            ]
        },
        matematica: {
            name: 'Matemática',
            icon: '➗',
            questions: [
                { text: 'Quanto é 12 × 8?', options: ['86', '96', '108', '88'], correct: 1 },
                { text: 'Qual é a raiz quadrada de 81?', options: ['7', '8', '9', '10'], correct: 2 },
                { text: 'Quanto é 3/4 de 100?', options: ['25', '50', '75', '80'], correct: 2 },
                { text: 'Qual é o próximo número: 2, 4, 8, 16...?', options: ['20', '24', '30', '32'], correct: 3 },
                { text: 'Quanto é 15% de 200?', options: ['20', '30', '40', '45'], correct: 1 },
                { text: 'Qual é o perímetro de um quadrado de lado 5?', options: ['10', '15', '20', '25'], correct: 2 },
                { text: 'Quanto é 7²?', options: ['14', '49', '56', '77'], correct: 1 },
                { text: 'Qual número é primo?', options: ['21', '27', '29', '33'], correct: 2 },
                { text: 'Quanto é 120 ÷ 6?', options: ['20', '18', '12', '24'], correct: 0 },
                { text: 'Qual é o valor de x em x + 8 = 20?', options: ['10', '12', '14', '28'], correct: 1 }
            ]
        },
        historia: {
            name: 'História',
            icon: '🏛️',
            questions: [
                { text: 'Em que ano o Brasil foi descoberto?', options: ['1500', '1822', '1889', '1492'], correct: 0 },
                { text: 'Quem proclamou a República no Brasil?', options: ['Dom Pedro II', 'Deodoro da Fonseca', 'José Bonifácio', 'Tiradentes'], correct: 1 },
                { text: 'Qual civilização construiu Machu Picchu?', options: ['Maias', 'Astecas', 'Incas', 'Romanos'], correct: 2 },
                { text: 'A Revolução Francesa começou em:', options: ['1789', '1815', '1492', '1914'], correct: 0 },
                { text: 'Qual foi o primeiro imperador do Brasil?', options: ['Dom João VI', 'Dom Pedro I', 'Dom Pedro II', 'Getúlio Vargas'], correct: 1 },
                { text: 'Quem pintou a Mona Lisa?', options: ['Michelangelo', 'Leonardo da Vinci', 'Van Gogh', 'Picasso'], correct: 1 },
                { text: 'A Segunda Guerra Mundial terminou em:', options: ['1918', '1939', '1945', '1960'], correct: 2 },
                { text: 'Qual povo criou a democracia ateniense?', options: ['Romanos', 'Egípcios', 'Gregos', 'Fenícios'], correct: 2 },
                { text: 'A Independência do Brasil ocorreu em:', options: ['1500', '1822', '1889', '1930'], correct: 1 },
                { text: 'Quem foi o líder da África do Sul contra o apartheid?', options: ['Nelson Mandela', 'Martin Luther King', 'Gandhi', 'Che Guevara'], correct: 0 }
            ]
        },
        ingles: {
            name: 'Inglês',
            icon: '🇬🇧',
            questions: [
                { text: 'What is the English word for "livro"?', options: ['Book', 'Table', 'Chair', 'Pen'], correct: 0 },
                { text: 'Which sentence is in the present continuous?', options: ['I eat.', 'I am eating.', 'I ate.', 'I will eat.'], correct: 1 },
                { text: 'What is the plural of "child"?', options: ['Childs', 'Childrens', 'Children', 'Childes'], correct: 2 },
                { text: 'Which word means "rápido"?', options: ['Slow', 'Fast', 'Late', 'Small'], correct: 1 },
                { text: 'Complete: She ___ a doctor.', options: ['am', 'is', 'are', 'be'], correct: 1 },
                { text: 'What is the past of "go"?', options: ['Goed', 'Gone', 'Went', 'Going'], correct: 2 },
                { text: 'Which is a color?', options: ['Blue', 'House', 'Water', 'Music'], correct: 0 },
                { text: 'What does "yesterday" mean?', options: ['Amanhã', 'Hoje', 'Ontem', 'Sempre'], correct: 2 },
                { text: 'Complete: We ___ to school every day.', options: ['go', 'goes', 'went', 'gone'], correct: 0 },
                { text: 'Which option is a greeting?', options: ['Goodbye', 'Hello', 'Thanks', 'Please'], correct: 1 }
            ]
        }
    };

    const elements = {
        selection: document.querySelector('#pvp-selection'),
        disciplineGrid: document.querySelector('#discipline-grid'),
        matchmaking: document.querySelector('#pvp-matchmaking'),
        matchmakingDiscipline: document.querySelector('#matchmaking-discipline'),
        matchmakingStatus: document.querySelector('#matchmaking-status'),
        matchmakingTime: document.querySelector('#matchmaking-time'),
        matchmakingRange: document.querySelector('#matchmaking-range'),
        cancel: document.querySelector('#cancel-matchmaking'),
        game: document.querySelector('#pvp-game'),
        result: document.querySelector('#pvp-result'),
        questionText: document.querySelector('#question-text'),
        questionDiscipline: document.querySelector('#question-discipline'),
        answerOptions: document.querySelector('#answer-options'),
        roundStatus: document.querySelector('#round-status'),
        firstAnswerStatus: document.querySelector('#first-answer-status'),
        roundNumber: document.querySelector('#round-number'),
        playerScore: document.querySelector('#player-score'),
        opponentScore: document.querySelector('#opponent-score'),
        playerElo: document.querySelector('#player-elo'),
        opponentElo: document.querySelector('#opponent-elo'),
        opponentName: document.querySelector('#opponent-name'),
        resultTitle: document.querySelector('#result-title'),
        resultDescription: document.querySelector('#result-description'),
        resultPlayerScore: document.querySelector('#result-player-score'),
        resultOpponentScore: document.querySelector('#result-opponent-score'),
        resultRank: document.querySelector('#result-rank'),
        resultElo: document.querySelector('#result-elo'),
        resultEloChange: document.querySelector('#result-elo-change'),
        playAgain: document.querySelector('#play-again')
    };

    let queueEntry = null;
    let currentMatch = null;
    let matchmakingTimer = null;
    let matchPollTimer = null;
    let resultTimer = null;
    let lastRenderedRound = -1;
    let lastResultRound = -1;

    function getElo() {
        return Math.max(0, Number(localStorage.getItem(`${eloPrefix}${userId}`)) || 1000);
    }

    function getRank(elo) {
        if (elo >= 2100) return 'Diamante';
        if (elo >= 1800) return 'Platina';
        if (elo >= 1500) return 'Ouro';
        if (elo >= 1200) return 'Prata';
        return 'Bronze';
    }

    function updateEloSummary() {
        const elo = getElo();
        const rank = getRank(elo);
        document.querySelector('#sidebar-elo').textContent = String(elo);
        document.querySelector('#sidebar-rank').textContent = rank;
        document.querySelector('#header-elo').textContent = `${elo} Elo`;
        document.querySelector('#header-rank').textContent = rank;
    }

    async function apiFetch(url, options = {}) {
        const headers = { ...(options.headers || {}) };
        if (options.method && options.method !== 'GET') {
            headers['Content-Type'] = 'application/json';
            headers['X-CSRFToken'] = csrfToken;
        }
        const response = await fetch(url, { ...options, headers });
        let data;
        try {
            data = await response.json();
        } catch (error) {
            throw new Error('Resposta inválida do servidor.');
        }
        if (!response.ok && response.status !== 202) {
            throw new Error(data.error || 'Não foi possível comunicar com o servidor.');
        }
        return { response, data };
    }

    function getMatchRange(waitSeconds) {
        if (waitSeconds < 5) return 150;
        if (waitSeconds < 10) return 300;
        if (waitSeconds < 15) return 600;
        return Infinity;
    }

    function getMatchRangeLabel(waitSeconds) {
        const range = getMatchRange(waitSeconds);
        return range === Infinity ? 'Qualquer Elo da mesma disciplina' : `Tolerância ±${range} Elo`;
    }

    async function startMatchmaking(discipline) {
        queueEntry = {
            playerId,
            name: playerName,
            discipline,
            elo: getElo(),
            joinedAt: Date.now()
        };

        elements.selection.hidden = true;
        elements.matchmaking.hidden = false;
        elements.matchmakingDiscipline.textContent = disciplines[discipline].name;
        elements.matchmakingStatus.textContent = 'A procurar jogador próximo do seu Elo...';

        try {
            const { data } = await apiFetch('/api/pvp/join', {
                method: 'POST',
                body: JSON.stringify(queueEntry)
            });
            if (data.matchId) {
                enterMatch(data.matchId);
                return;
            }
            matchmakingTimer = window.setInterval(async () => {
                const waitSeconds = Math.floor((Date.now() - queueEntry.joinedAt) / 1000);
                elements.matchmakingTime.textContent = `${waitSeconds}s`;
                elements.matchmakingRange.textContent = getMatchRangeLabel(waitSeconds);
                try {
                    const { data: status } = await apiFetch(`/api/pvp/status?playerId=${encodeURIComponent(playerId)}`);
                    if (status.matchId) {
                        enterMatch(status.matchId);
                    }
                } catch (error) {
                    elements.matchmakingStatus.textContent = error.message;
                }
            }, 500);
        } catch (error) {
            elements.matchmakingStatus.textContent = error.message;
        }
    }

    async function cancelMatchmaking() {
        window.clearInterval(matchmakingTimer);
        try {
            await apiFetch('/api/pvp/leave', {
                method: 'POST',
                body: JSON.stringify({ playerId })
            });
        } catch (error) {
            elements.matchmakingStatus.textContent = error.message;
        }
        queueEntry = null;
        elements.matchmaking.hidden = true;
        elements.selection.hidden = false;
    }

    async function enterMatch(matchId) {
        window.clearInterval(matchmakingTimer);
        matchmakingTimer = null;
        try {
            const { data } = await apiFetch(`/api/pvp/match/${encodeURIComponent(matchId)}`);
            currentMatch = data;
            elements.matchmaking.hidden = true;
            elements.game.hidden = false;
            queueEntry = null;
            lastRenderedRound = -1;
            lastResultRound = -1;
            renderMatch();
            matchPollTimer = window.setInterval(renderMatch, 300);
        } catch (error) {
            elements.matchmakingStatus.textContent = error.message;
        }
    }

    function getOpponent() {
        return currentMatch.players.find((player) => player.id !== playerId);
    }

    async function renderMatch() {
        if (!currentMatch) return;
        try {
            const { data } = await apiFetch(`/api/pvp/match/${encodeURIComponent(currentMatch.id)}`);
            currentMatch = data;
        } catch (error) {
            elements.roundStatus.textContent = error.message;
            return;
        }
        if (currentMatch.status === 'finished') {
            finishMatch();
            return;
        }

        const opponent = getOpponent();
        elements.roundNumber.textContent = `${currentMatch.round + 1} / 10`;
        elements.playerScore.textContent = String(currentMatch.scores[playerId] || 1);
        elements.opponentScore.textContent = String(currentMatch.scores[opponent.id] || 1);
        elements.playerElo.textContent = `${getElo()} Elo`;
        elements.opponentElo.textContent = `${opponent.elo} Elo`;
        elements.opponentName.textContent = opponent.name;

        if (lastRenderedRound !== currentMatch.round) {
            lastRenderedRound = currentMatch.round;
            renderQuestion();
        }
        if (currentMatch.roundResult && lastResultRound !== currentMatch.round) {
            renderRoundResult(currentMatch.roundResult);
        }
    }

    function renderQuestion() {
        const question = disciplines[currentMatch.discipline].questions[currentMatch.questionIds[currentMatch.round]];
        elements.questionDiscipline.textContent = disciplines[currentMatch.discipline].name;
        elements.questionText.textContent = question.text;
        elements.roundStatus.textContent = '';
        elements.firstAnswerStatus.textContent = 'Responda primeiro';
        elements.answerOptions.replaceChildren();
        question.options.forEach((option, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'answer-option';
            button.textContent = option;
            button.addEventListener('click', () => submitAnswer(index));
            elements.answerOptions.appendChild(button);
        });
    }

    async function submitAnswer(optionIndex) {
        if (!currentMatch || currentMatch.status !== 'playing') return;
        elements.firstAnswerStatus.textContent = 'Resposta enviada';
        elements.roundStatus.textContent = 'A aguardar o resultado da ronda...';
        elements.answerOptions.querySelectorAll('button').forEach((button) => {
            button.disabled = true;
        });
        try {
            const { data } = await apiFetch(`/api/pvp/match/${encodeURIComponent(currentMatch.id)}/answer`, {
                method: 'POST',
                body: JSON.stringify({
                    playerId,
                    round: currentMatch.round,
                    optionIndex,
                    timestamp: Date.now() / 1000
                })
            });
            currentMatch = data;
            if (currentMatch.roundResult) renderRoundResult(currentMatch.roundResult);
        } catch (error) {
            elements.roundStatus.textContent = error.message;
        }
    }

    function renderRoundResult(firstAnswer) {
        if (!currentMatch || lastResultRound === currentMatch.round) return;
        lastResultRound = currentMatch.round;
        const question = disciplines[currentMatch.discipline].questions[currentMatch.questionIds[currentMatch.round]];
        const correct = firstAnswer.optionIndex === question.correct;

        const optionButtons = elements.answerOptions.querySelectorAll('button');
        optionButtons.forEach((button, index) => {
            button.disabled = true;
            if (index === question.correct) button.classList.add('correct');
            if (index === firstAnswer.optionIndex && !correct) button.classList.add('incorrect');
        });

        const isMe = firstAnswer.playerId === playerId;
        elements.roundStatus.textContent = correct
            ? `${isMe ? 'Você respondeu' : 'O adversário respondeu'} primeiro e acertou! +1 ponto`
            : `${isMe ? 'Você respondeu' : 'O adversário respondeu'} primeiro e errou. -1 ponto`;

        window.clearTimeout(resultTimer);
        resultTimer = window.setTimeout(() => advanceRound(), 1700);
    }

    async function advanceRound() {
        if (!currentMatch) return;
        try {
            const { data } = await apiFetch(`/api/pvp/match/${encodeURIComponent(currentMatch.id)}/advance`, {
                method: 'POST',
                body: JSON.stringify({ playerId })
            });
            currentMatch = data;
            if (currentMatch.status === 'finished') finishMatch();
            else renderMatch();
        } catch (error) {
            elements.roundStatus.textContent = error.message;
        }
    }

    function updateEloForMatch(match) {
        const updateKey = `${eloUpdatePrefix}${match.id}:${playerId}`;
        if (localStorage.getItem(updateKey)) return;
        const opponent = match.players.find((player) => player.id !== playerId);
        const oldElo = getElo();
        const playerScore = match.scores[playerId] || 1;
        const opponentScore = match.scores[opponent.id] || 1;
        const result = playerScore > opponentScore ? 1 : playerScore < opponentScore ? 0 : 0.5;
        const expected = 1 / (1 + Math.pow(10, (opponent.elo - oldElo) / 400));
        const change = Math.round(24 * (result - expected));
        const newElo = Math.max(0, oldElo + change);
        localStorage.setItem(`${eloPrefix}${userId}`, String(newElo));
        localStorage.setItem(updateKey, JSON.stringify({ oldElo, newElo, change }));
        elements.resultEloChange.textContent = `${change >= 0 ? '+' : ''}${change} Elo`;
        elements.resultEloChange.style.color = change >= 0 ? 'var(--green)' : 'var(--red)';
    }

    function finishMatch() {
        window.clearInterval(matchPollTimer);
        matchPollTimer = null;
        const match = currentMatch;
        const opponent = match.players.find((player) => player.id !== playerId);
        const playerScore = match.scores[playerId] || 1;
        const opponentScore = match.scores[opponent.id] || 1;
        updateEloForMatch(match);

        elements.game.hidden = true;
        elements.result.hidden = false;
        elements.resultPlayerScore.textContent = String(playerScore);
        elements.resultOpponentScore.textContent = String(opponentScore);
        elements.resultTitle.textContent = playerScore > opponentScore
            ? 'Vitória!'
            : playerScore < opponentScore ? 'Derrota' : 'Empate';
        elements.resultDescription.textContent = playerScore > opponentScore
            ? 'Você venceu as 10 rondas.'
            : playerScore < opponentScore ? 'O adversário venceu esta partida.' : 'A partida terminou empatada.';
        const elo = getElo();
        elements.resultElo.textContent = `${elo} Elo`;
        elements.resultRank.textContent = getRank(elo);
        updateEloSummary();
    }

    function renderDisciplineCards() {
        Object.entries(disciplines).forEach(([id, discipline]) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'discipline-card';
            button.innerHTML = `<strong>${discipline.icon} ${discipline.name}</strong><span>10 perguntas · matchmaking competitivo</span>`;
            button.addEventListener('click', () => startMatchmaking(id));
            elements.disciplineGrid.appendChild(button);
        });
    }

    elements.cancel.addEventListener('click', cancelMatchmaking);
    elements.playAgain.addEventListener('click', () => {
        elements.result.hidden = true;
        elements.selection.hidden = false;
        currentMatch = null;
    });

    renderDisciplineCards();
    updateEloSummary();
})();
