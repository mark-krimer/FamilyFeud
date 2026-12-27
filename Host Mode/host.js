import { Logic } from "../JSs/logic.js";
// import { questions2026 } from "../Question Presets/questionsTest.js";
// import { fastMoneyQuestions2026 } from "../Question Presets/questionsTest.js";
import { sampleQuestions } from "../Question Presets/questionsTest.js";
import { sampleFastMoneyQuestions } from "../Question Presets/questionsTest.js";

// const mainGameQuestions = questions2026;
// const fastMoneyQuestions = fastMoneyQuestions2026;

const mainGameQuestions = sampleQuestions;
const fastMoneyQuestions = sampleFastMoneyQuestions;

const channel = new BroadcastChannel("family_feud_channel");
const gameLogic = new Logic(mainGameQuestions);

const hostQuestionTitle = document.getElementById("hostQuestion");
const hostAnswersContainer = document.getElementById("hostAnswers");
const nextQuestionBtn = document.getElementById("nextQuestionBtn");

const toggleScoresBtn = document.getElementById("showScore");
const awardToActiveBtn = document.getElementById("awardToActive");

const teamNameInput = document.getElementById("teamName");
const addTeamBtn = document.getElementById("addTeamBtn");
const teamDisplay = document.getElementById("teamDisplayContainer");

let teamIdCounter = 1;
let teams = [];
let currentTeamIndex = null; // 0-based index into `teams`

function broadcastTeams() {
	channel.postMessage({
		type: "updateTeams",
		teams: teams,
		activeIndex: currentTeamIndex,
	});
}

function setActiveTeam(index) {
	currentTeamIndex = index;

	document.querySelectorAll(".team").forEach((card, i) => {
		card.classList.toggle("active-team", i === index);
	});

	broadcastTeams();
}

function populateHostMode(question) {
	hostQuestionTitle.textContent = question.question;
	hostAnswersContainer.innerHTML = "";

	question.answers.forEach((answer, index) => {
		if (index % 2 === 0 && index !== 0) {
			hostAnswersContainer.appendChild(document.createElement("br"));
		}

		const button = document.createElement("button");
		button.className = "answer";
		button.textContent = `${index + 1}. ${answer.answer} (${answer.points} pts)`;

		button.addEventListener("click", () => {
			if (currentTeamIndex === null) {
				alert("Click a team first to set who is playing!");
				return;
			}

			button.disabled = true;

			channel.postMessage({
				type: "addToBank",
				points: Number(answer.points),
			});

			channel.postMessage({
				type: "revealAnswer",
				index: index,
			});
			broadcastTeams();
		});

		hostAnswersContainer.appendChild(button);
	});
}

function setupComplete() {
	if (teams.length >= 2) {
		teamNameInput.style.display = "none";
		addTeamBtn.style.display = "none";
		broadcastTeams();
		return true;
	}

	alert("NOT ENOUGH TEAMS. Current Team Count: " + teams.length);
	return false;
}

nextQuestionBtn.addEventListener("click", () => {
	if (!setupComplete()) return;

	try {
		const nextQ = gameLogic.selectRandomQuestion();
		populateHostMode(nextQ);

		channel.postMessage({
			type: "nextQuestion",
			question: nextQ,
		});
	} catch (err) {
		alert("All questions have been played!");
	}
});

strikeBtn.addEventListener("click", () => {
	channel.postMessage({
		type: "strike",
	});
});

addTeamBtn.addEventListener("click", function () {
	let teamName = teamNameInput.value.trim();
	if (teamName === "") return;

	const teamIndex = teams.length; // 0 for 1st team, 1 for 2nd, etc.
	const teamId = `team${teamIdCounter}`;

	const teamElement = document.createElement("div");
	teamElement.className = "team"; // Fixed: className instead of class
	teamElement.id = teamId;
	teamElement.innerHTML = `
        <h1>${teamName}</h1>
        <p>Score: <span class="teamScore">0</span></p>
    `;

	teamElement.addEventListener("click", () => {
		channel.postMessage({
			type: "resetStrikes",
		});
		setActiveTeam(teamIndex);
	});

	teamDisplay.append(teamElement);

	teams.push({
		id: teamId,
		name: teamName,
		score: 0,
	});

	// Automatically select the first team added as active by default
	if (teams.length === 1) {
		setActiveTeam(0);
	}

	teamIdCounter++;
	teamNameInput.value = "";
	broadcastTeams();
});

toggleScoresBtn.addEventListener("click", function () {
	if (toggleScoresBtn.innerHTML == "Show Scores") {
		toggleScoresBtn.innerHTML = "Hide Scores";
	} else if (toggleScoresBtn.innerHTML == "Hide Scores") {
		toggleScoresBtn.innerHTML = "Show Scores";
	}

	channel.postMessage({
		type: "toggleScores",
	});
});

awardToActiveBtn.addEventListener("click", function () {
	channel.postMessage({
		type: "awardPointsToActiveTeam",
		teams: teams,
		activeIndex: currentTeamIndex,
	});
});

// Syncing with TV screen
channel.onmessage = (event) => {
	const message = event.data;
	if (!message || !message.type) return;

	if (message.type === "changePlayingTeam" && teams.length > 0) {
		const nextIndex = (currentTeamIndex + 1) % teams.length;
		setActiveTeam(nextIndex);
	}

	if (message.type === "updateTeams") {
		// Sync local teams array with the updated scores from logic.js
		teams = message.teams;

		// Update each team's score on host.html
		teams.forEach((team) => {
			const hostScoreEl = document.querySelector(`#${team.id} .teamScore`);
			if (hostScoreEl) {
				hostScoreEl.textContent = team.score;
			}
		});
	}
};

//! ===========
//! Fast Money
//! ===========

const FM_COLORS = [
	{ main: "#60a5fa", dark: "#1e3a8a" }, // Blue
	{ main: "#4ade80", dark: "#14532d" }, // Emerald
	{ main: "#fbbf24", dark: "#78350f" }, // Amber
	{ main: "#fb7185", dark: "#881337" }, // Rose
	{ main: "#c084fc", dark: "#4c1d95" }, // Violet
	{ main: "#22d3ee", dark: "#164e63" }, // Cyan
];

let fmActiveTeam = 1; // 1-indexed
let fmTeamsData = [];
let fmTimerInterval = null;
let fmUsedAnswers = [];
let fmTimeLeft = 25;

const fmHostPanel = document.getElementById("fmHostPanel");
const fmHostRows = document.getElementById("fmHostRows");

function applyActiveTeamTheme() {
	const currentTeam = fmTeamsData[fmActiveTeam - 1];
	if (!currentTeam) return;
	fmHostPanel.style.setProperty("--fm-team-color", currentTeam.color.main);
}

// Initialize team data structure using real team names
function initFmTeams() {
	const sourceTeams = typeof teams !== "undefined" && teams.length > 0 ? teams : [{ name: "Team 1" }, { name: "Team 2" }, { name: "Team 3" }];

	// Reset used answers for every question slot
	fmUsedAnswers = fastMoneyQuestions.map(() => new Set());

	fmTeamsData = sourceTeams.map((t, i) => ({
		name: t.name,
		color: FM_COLORS[i % FM_COLORS.length],
		hidden: false,
		total: Number(t.score) || 0, // <-- starts at their current points instead of 0
		slots: fastMoneyQuestions.map(() => ({
			answer: "",
			points: 0,
			ptsRevealed: false,
		})),
	}));
}

// Start Fast Money
document.getElementById("startFastMoneyBtn").addEventListener("click", () => {
	initFmTeams();
	fmActiveTeam = 1;

	// document.querySelector(".controls-grid").style.display = "none";
	document.querySelector("#hostQuestion").style.display = "none";
	document.querySelector("#hostAnswers").style.display = "none";
	document.querySelector("#startFastMoneyBtn").style.display = "none";
	fmHostPanel.style.display = "block";

	applyActiveTeamTheme();
	renderFmTeamSelector();
	renderFmHostRows();

	channel.postMessage({
		type: "startFastMoney",
		teamCount: fmTeamsData.length,
		teamNames: fmTeamsData.map((t) => t.name),
		teamScores: fmTeamsData.map((t) => t.total), // <-- send starting scores
		questionCount: fastMoneyQuestions.length,
	});
});

// Dynamically build color-coded Team Switcher + Hide/Show pairs
function renderFmTeamSelector() {
	const selector = document.getElementById("fmTeamSelector");
	selector.innerHTML = "";

	fmTeamsData.forEach((team, idx) => {
		const teamNum = idx + 1;
		const isActive = fmActiveTeam === teamNum;

		const group = document.createElement("div");
		group.className = `fm-team-group${isActive ? " is-active" : ""}`;
		group.style.setProperty("--team-color", team.color.main);
		group.style.setProperty("--team-color-dark", team.color.dark);

		// Edit button with real team name (truncates cleanly if long)
		const selectBtn = document.createElement("button");
		selectBtn.className = "fm-select-team-btn";
		selectBtn.title = team.name;
		selectBtn.textContent = isActive ? `● ${team.name}` : team.name;
		selectBtn.addEventListener("click", () => {
			fmActiveTeam = teamNum;
			applyActiveTeamTheme();
			renderFmTeamSelector();
			renderFmHostRows();
		});

		// Hide / Show button paired inside the same colored card
		const hideBtn = document.createElement("button");
		hideBtn.className = `fm-hide-team-btn${team.hidden ? " is-hidden" : ""}`;
		hideBtn.textContent = team.hidden ? "Show" : "Hide";
		hideBtn.addEventListener("click", () => {
			team.hidden = !team.hidden;
			hideBtn.classList.toggle("is-hidden", team.hidden);
			hideBtn.textContent = team.hidden ? "Show" : "Hide";
			channel.postMessage({
				type: "fmToggleTeam",
				teamIndex: idx,
				hide: team.hidden,
			});
		});

		group.appendChild(selectBtn);
		group.appendChild(hideBtn);
		selector.appendChild(group);
	});
}

// Countdown Timer
function startFmTimer(seconds) {
	clearInterval(fmTimerInterval);
	fmTimeLeft = seconds;
	channel.postMessage({ type: "fmUpdateTimer", time: fmTimeLeft });

	fmTimerInterval = setInterval(() => {
		fmTimeLeft--;
		channel.postMessage({ type: "fmUpdateTimer", time: fmTimeLeft });
		if (fmTimeLeft <= 0) {
			clearInterval(fmTimerInterval);
		}
	}, 1000);
}

document.getElementById("fmTimer25Btn").addEventListener("click", () => {
	startFmTimer(25);
	channel.postMessage({ type: "playFMTheme" });
});
document.getElementById("fmTimer30Btn").addEventListener("click", () => {
	startFmTimer(30);
	channel.postMessage({ type: "playFMTheme" });
});
document.getElementById("fmPauseBtn").addEventListener("click", () => {
	clearInterval(fmTimerInterval);
	channel.postMessage({ type: "stopFMTheme" });
});

// Render Host Question Rows (Two-Step: Show Answer -> Reveal Points)
function renderFmHostRows() {
	fmHostRows.innerHTML = "";
	const teamIdx = fmActiveTeam - 1;
	const currentTeam = fmTeamsData[teamIdx];

	fastMoneyQuestions.forEach((q, slotIndex) => {
		const slotState = currentTeam.slots[slotIndex];

		const row = document.createElement("div");
		row.className = "fm-host-row";

		row.innerHTML = `
			<p class="fm-host-question">
				<span class="fm-team-badge" title="${currentTeam.name}">${currentTeam.name}</span>
				<span>Q${slotIndex + 1}: ${q.question}</span>
			</p>
			<div class="fm-host-controls">
				<input type="text" class="fm-host-input" id="fmInput-${slotIndex}"
					placeholder="Type answer..." value="${slotState.answer}" />
				<button class="fm-pts-btn fm-show-ans-btn" id="fmShowAns-${slotIndex}">Show Answer</button>
				<button class="fm-pts-btn fm-reveal-pts-btn" id="fmRevealPts-${slotIndex}"
					${slotState.ptsRevealed ? "disabled" : ""}>
					${slotState.ptsRevealed ? `Shown (${slotState.points})` : "Reveal Points"}
				</button>
			</div>
			<div class="fm-pts-container" id="fmPtsBtns-${slotIndex}"></div>
		`;

		fmHostRows.appendChild(row);

		const inputEl = row.querySelector(`#fmInput-${slotIndex}`);
		const showAnsBtn = row.querySelector(`#fmShowAns-${slotIndex}`);
		const revealPtsBtn = row.querySelector(`#fmRevealPts-${slotIndex}`);
		const ptsContainer = row.querySelector(`#fmPtsBtns-${slotIndex}`);

		showAnsBtn.addEventListener("click", () => {
			const typed = inputEl.value.trim();
			slotState.answer = typed;

			channel.postMessage({
				type: "fmShowAnswer",
				teamIndex: teamIdx,
				slot: slotIndex,
				answer: typed,
			});
		});

		const usedSet = fmUsedAnswers[slotIndex];

		const options = [
			...q.answers.map((a) => ({ label: `${a.answer} (${a.points})`, text: a.answer, pts: a.points })),
			{ label: "0", text: "", pts: 0 },
		];

		options.forEach((opt) => {
			const btn = document.createElement("button");
			btn.className = "fm-pts-btn";
			btn.textContent = opt.label;

			// Disable if another team already took this answer (never disable "0")
			const normalizedText = opt.text.trim().toLowerCase();
			if (opt.pts > 0 && normalizedText && usedSet.has(normalizedText)) {
				btn.disabled = true;
				btn.classList.add("fm-pts-used");
			}

			btn.addEventListener("click", () => {
				if (btn.disabled) return;
				if (!inputEl.value.trim() && opt.text) {
					inputEl.value = opt.text;
				}
				slotState.answer = inputEl.value.trim();
				slotState.points = opt.pts;
				slotState.usedKey = opt.text ? opt.text.trim().toLowerCase() : "";
				revealPtsBtn.textContent = `Reveal (${opt.pts})`;
			});
			ptsContainer.appendChild(btn);
		});

		// Reveal points on TV, lock out duplicate answer, and update real team score
		revealPtsBtn.addEventListener("click", () => {
			if (slotState.ptsRevealed) return;
			slotState.ptsRevealed = true;
			currentTeam.total += slotState.points;

			// Mark this answer as used (skip "0")
			const chosenKey = slotState.usedKey || slotState.answer.trim().toLowerCase();
			if (slotState.points > 0 && chosenKey) {
				usedSet.add(chosenKey);
			}

			// Add points to the real team score and sync Host + TV
			if (typeof teams !== "undefined" && teams[teamIdx]) {
				teams[teamIdx].score += slotState.points;
				const hostScoreEl = document.querySelector(`#${teams[teamIdx].id} .teamScore`);
				if (hostScoreEl) {
					hostScoreEl.textContent = teams[teamIdx].score;
				}
				broadcastTeams();
			}

			revealPtsBtn.disabled = true;
			revealPtsBtn.textContent = `Shown (${slotState.points})`;

			// Re-render so the used answer greys out right away
			renderFmHostRows();

			channel.postMessage({
				type: "fmRevealPoints",
				teamIndex: teamIdx,
				slot: slotIndex,
				answer: slotState.answer,
				points: slotState.points,
				teamTotal: currentTeam.total,
			});
		});
	});
}

document.getElementById("clap").addEventListener("click", () => channel.postMessage({ type: "playClapSFX" }));
document.getElementById("theme").addEventListener("click", () => channel.postMessage({ type: "playMainTheme" }));
