const channel = new BroadcastChannel("family_feud_channel");

export class Logic {
	constructor(questions) {
		this.questions = questions;
		this.usedQuestions = [];
		this.currentTeam = 1;

		this.roundPointBank = 0;
	}

	selectRandomQuestion = () => {
		if (this.usedQuestions.length >= this.questions.length) {
			throw new Error("No Questions Found");
		}

		let randomNum;
		do {
			randomNum = Math.floor(Math.random() * this.questions.length);
		} while (this.usedQuestions.includes(randomNum));

		this.resetBank();

		this.usedQuestions.push(randomNum);
		return this.questions[randomNum];
	};

	switchToNextTeam = () => {
		if (teams.length === 0 || currentTeamIndex === null) return;

		// Loops back to 0 when it reaches the end of the array
		const nextIndex = (currentTeamIndex + 1) % teams.length;
		setActiveTeam(nextIndex);
	};

	awardPointsToActiveTeam = (teams, currentTeamIndex) => {
		const activeTeam = teams[currentTeamIndex];
		activeTeam.score += this.roundPointBank;
		this.roundPointBank = 0;

		// Update Host UI card
		const hostScoreElem = document.querySelector(`#${activeTeam.id} .teamScore`);
		if (hostScoreElem) {
			hostScoreElem.textContent = activeTeam.score;
		}

		channel.postMessage({
			type: "updateTeams",
			teams: teams,
			activeIndex: currentTeamIndex,
		});
	};

	addToBank = (points) => {
		this.roundPointBank += points;
	};

	resetBank = () => {
		this.roundPointBank = 0;
	};
}
