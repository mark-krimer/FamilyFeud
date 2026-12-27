import { Client } from "./client.js";
import { Logic } from "./logic.js";

const channel = new BroadcastChannel("family_feud_channel");
const client = new Client();
const logic = new Logic();

const sounds = {
	ding: new Audio("sounds/ding.mp3"),
	strike: new Audio("sounds/strike.mp3"),
	reveal: new Audio("sounds/reveal.mp3"),
	clap: new Audio("sounds/clap.mp3"),
	mainTheme: new Audio("sounds/theme.mp3"),
	FMtheme: new Audio("sounds/FMtheme.mp3"),
	FMding: new Audio("sounds/FMDing.mp3"),
};

function playSound(name, startOffset = 0) {
	const audio = sounds[name];
	if (!audio) return;

	// Reset to the start so rapid clicks replay immediately
	audio.currentTime = startOffset;
	audio.volume = 0.7;

	setTimeout(() => {
		audio.pause();
		audio.currentTime = 0;
	}, 28000);

	audio.play().catch((err) => console.warn("Audio blocked until user interacts with TV page:", err));
}

channel.onmessage = (event) => {
	const message = event.data;
	if (!message || !message.type) return;

	switch (message.type) {
		case "revealAnswer":
			playSound("ding");
			client.revealAnswer(message.index);
			break;
		case "nextQuestion":
			logic.resetBank();
			client.displayQuestion(message.question);
			break;
		case "strike":
			playSound("strike", 1);
			client.strike();
			break;
		case "updateTeams":
			client.renderScores(message.teams, message.activeIndex);
			break;
		case "toggleScores":
			document.getElementById("scoresWrapper").classList.remove("hidden");
			client.toggleScores();
			break;
		case "resetStrikes":
			client.resetStrikes();
			break;
		case "addToBank":
			logic.addToBank(message.points);
			break;
		case "awardPointsToActiveTeam":
			logic.awardPointsToActiveTeam(message.teams, message.activeIndex);
			break;

		//! Fast Money
		case "startFastMoney": {
			document.getElementById("question").classList.add("hidden");
			document.getElementById("answersWrapper").classList.add("hidden");
			document.getElementById("scoresWrapper").classList.add("hidden");
			document.getElementById("fastMoneyWrapper").classList.remove("hidden");

			const fmBoard = document.getElementById("fmBoard");
			fmBoard.innerHTML = "";

			// Set exact column count (e.g., 2 teams = 2 cols, 3 teams = 3 cols)
			fmBoard.style.gridTemplateColumns = `repeat(${message.teamCount}, 1fr)`;

			message.teamNames.forEach((name, teamIdx) => {
				const startingScore = message.teamScores ? message.teamScores[teamIdx] : 0;
				const col = document.createElement("div");
				col.id = `fmTeamCol-${teamIdx}`;
				col.className = "fm-column";

				let rowsHtml = `<div class="fm-col-header">${name} — <span id="fmTeamTotal-${teamIdx}">${startingScore}</span></div>`;
				for (let i = 0; i < message.questionCount; i++) {
					rowsHtml += `
			<div class="fm-row" data-slot="${i}">
				<span class="fm-ans"></span>
				<span class="fm-pts"></span>
			</div>`;
				}
				col.innerHTML = rowsHtml;
				fmBoard.appendChild(col);
			});
			break;
		}
		case "fmToggleTeam":
			document.getElementById(`fmTeamCol-${message.teamIndex}`)?.classList.toggle("fm-masked", message.hide);
			break;
		case "fmUpdateTimer": {
			const timerEl = document.getElementById("fmTimer");
			timerEl.textContent = message.time;
			timerEl.classList.toggle("is-urgent", message.time > 0 && message.time <= 5);
			break;
		}
		case "fmShowAnswer": {
			playSound("reveal");
			const col = document.getElementById(`fmTeamCol-${message.teamIndex}`);
			const row = col.querySelector(`[data-slot="${message.slot}"]`);
			const ansEl = row.querySelector(".fm-ans");
			ansEl.textContent = message.answer.toUpperCase();
			client.triggerAnim(ansEl, "fm-ans-reveal");
			break;
		}
		case "fmRevealPoints": {
			const col = document.getElementById(`fmTeamCol-${message.teamIndex}`);
			const row = col.querySelector(`[data-slot="${message.slot}"]`);
			if (message.answer) {
				row.querySelector(".fm-ans").textContent = message.answer.toUpperCase();
			}

			const ptsEl = row.querySelector(".fm-pts");
			ptsEl.textContent = message.points;
			ptsEl.textContent == 0 ? playSound("strike", 1) : playSound("FMding");
			client.triggerAnim(ptsEl, "fm-pts-reveal");

			const totalEl = document.getElementById(`fmTeamTotal-${message.teamIndex}`);
			totalEl.textContent = message.teamTotal;
			client.triggerAnim(totalEl, "fm-score-pop");
			break;
		}

		// SFX
		case "playClapSFX": {
			playSound("clap");
			break;
		}
		case "playMainTheme": {
			playSound("mainTheme");
			break;
		}
		case "playFMTheme": {
			playSound("FMtheme");
			break;
		}
		case "stopFMTheme": {
			sounds.FMtheme.pause();
			sounds.FMtheme.currentTime = 0;
			break;
		}
	}
};

//todo			TODO (Base Game)
//todo//  - Hide answers by default
//todo//  - Make questions reveal on click
//todo//  - Custom team names
//todo//  - Family feud scoring system
//todo//  - Strikes (big X on strike 1, 2, 3)
//todo//  - Persistent score across rounds
//todo//  - Strike reset (Switching teams)
//todo//  - Add css
//todo//  - Sound effects (correct answer, buzzer, background music??, victory)

//todo			TODO (HostMode)
//todo//  - A seperate HTML/JS that works seperately
//todo//  - Sync Hostmode and screen
//todo//  - Method to switch between questions
//todo//  - Populate HostMode view with correctly linked answer reveal buttons
//todo//  - Visable questions and answers + point values
//todo//  - Remote question reveal
//todo//  - Remote strike trigger
//todo//  - Remote score showing option

//todo			TODO (Fast Money)
//todo//  - Split board view (p1 left, p2 right)
//todo//  - Individual points per team
//todo//  - Target tracker
//todo//  - Countdown (with ticking sound effect)
//todo//  - Host mode integration (write down answer / score, hide p1 answers)
//todo//  - Win / lose (celebratory effects)
