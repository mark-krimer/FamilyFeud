## How to Run Locally
Because this app uses ES Modules and the BroadcastChannel API, it needs to be served over a local web server (opening the HTML files directly via `file://` won't work).

1. Download or clone this repository.
2. Start a local server inside the project folder—for example:
   - **VS Code:** Use the **Live Server** extension.
   - **Terminal:** Run `python3 -m http.server 8000`
3. Open **both** pages in the same browser:
   - **TV Board:** `http://localhost:8000/index.html` (click once on the page to unlock audio)
   - **Host Panel:** `http://localhost:8000/host.html`
