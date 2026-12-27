const channel = new BroadcastChannel("family_feud_channel");

export class Client {
	constructor() {
		this.questionsDiv = document.getElementById("question");
		this.answersDiv = document.getElementById("answersWrapper");
		this.scoresDiv = document.getElementById("scoresWrapper");

		this.strikeOverlay = document.getElementById("strikeOverlay");
		this.strikeText = document.getElementById("strikeText");
		this.strikes = 0;
		this.strikeTimeout = null;
	}

	displayQuestion = (question) => {
		this.strikes = 0; // Reset strikes on new question
		this.questionsDiv.innerHTML = `<h1>${question.question}</h1>`;
		this.answersDiv.innerHTML = "";

		question.answers.forEach((answer) => {
			this.answersDiv.innerHTML += `
            <div class="answerBox hidden">
                <div class="answerInner">
                    <div class="answerFront"></div>
                    <div class="answerBack">
                        <h3>${answer.answer}</h3>
                        <p>${answer.points}</p>
                    </div>
                </div>
            </div>`;
		});

		document.querySelectorAll(".answerBox").forEach((answer) => {
			answer.addEventListener("click", () => {
				answer.classList.toggle("hidden");
			});
		});
	};

	revealAnswer = (index) => {
		const answerBoxes = document.querySelectorAll(".answerBox");
		if (answerBoxes[index]) {
			answerBoxes[index].classList.remove("hidden");
		}
	};

	renderScores = (teams, activeIndex) => {
		this.scoresDiv.innerHTML = "";
		teams.forEach((team, index) => {
			const activeClass = index === activeIndex ? "active-team" : "";
			this.scoresDiv.innerHTML += `
                <div class="team-scoreboard ${activeClass}">
                    <h2>${team.name}</h2>
                    <p>${team.score}</p>
                </div>
            `;
		});
	};

	toggleScores = () => {
		this.scoresDiv.classList.toggle("hideScore");
	};

	strike = () => {
		this.strikes += 1;

		// Repeat "X" for 1, 2, or 3 strikes (e.g., "X", "X X", "X X X")
		this.strikeText.textContent = Array(this.strikes).fill("x").join(" ");

		this.strikeOverlay.classList.remove("hidden");
		clearTimeout(this.strikeTimeout);

		// Hide the X after 2 seconds
		this.strikeTimeout = setTimeout(() => {
			this.strikeOverlay.classList.add("hidden");
		}, 2000);

		if (this.strikes >= 3) {
			this.strikes = 0;
			channel.postMessage({ type: "changePlayingTeam" });
		}
	};

	resetStrikes = () => {
		this.strikes = 0;
	};

	triggerAnim = (el, className) => {
		if (!el) return;
		el.classList.remove(className);
		void el.offsetWidth;
		el.classList.add(className);
	};
}
