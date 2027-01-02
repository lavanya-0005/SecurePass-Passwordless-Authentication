# SecurePass | Passwordless Authentication

**[Try the live demo](https://lavanya-0005.github.io/SecurePass-Passwordless-Authentication/docs/)** · [Browser source](docs/) · [Flask API](app.py) · [![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/lavanya-balaga-64b033319/)

SecurePass is a B.Tech computer science project that explores how a face or voice sample can replace a typed password. Register an alias, try a second sample, then review the match result in the dashboard.

## Try it in your browser

1. Open the live demo and choose **Face** or **Voice**. Enter a made-up username.
2. For face registration, select **Start Camera**, center one face and select **Register Face**. For voice registration, select **Register Voice** and read the displayed phrase for five seconds.
3. Use the same username and method to log in. Restart the camera for face login or repeat the phrase for voice login.
4. Open **Dashboard** to review login attempts. Use **Reports** to save a PDF or download an Excel workbook.

The demo processes samples in your browser. Refresh the page or select **Clear session** to clear profiles and history. Exported reports remain on your device.

## How the two versions work

| Feature | GitHub Pages demo | Local Flask application |
| --- | --- | --- |
| Interface | [docs/](docs/) | [frontend/](frontend/) |
| Face matching | face-api.js in the browser | OpenCV, face_recognition and dlib |
| Voice matching | Web Audio frequency comparison | Librosa MFCC features and cosine similarity |
| Data | Current tab only | SQLite, local face encodings and audio files |
| Reports | Browser print and Excel export | ReportLab and OpenPyXL |

The browser demo runs independently of Flask. The local app records voice through the microphone on the computer running Python.

## Run locally on Windows

Download the repository using **Code → Download ZIP**, extract it and open the folder containing `app.py` in VS Code.

### Browser demo

Run this command in the project folder and open [localhost:8000](http://localhost:8000/).

```powershell
py -m http.server 8000 --bind 127.0.0.1 --directory docs
```

### Flask application

Use Python 3.10 with a webcam and microphone. Building dlib from source may require CMake and Visual Studio C++ Build Tools.

```powershell
py -3.10 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip install scikit-learn
.\.venv\Scripts\python.exe app.py
```

Keep the backend running on port 5000. Open a second terminal in the project folder and serve the frontend.

```powershell
py -m http.server 8080 --bind 127.0.0.1 --directory frontend
```

Open [localhost:8080](http://localhost:8080/) and allow camera access when prompted.

## Project structure

- [app.py](app.py) and [config.py](config.py) define API routes and initialize SQLite.
- [face/](face/) and [voice/](voice/) handle enrollment and matching.
- [admin/](admin/) provides user management and login statistics.
- [reports/](reports/) generates PDF and Excel login reports.

## Privacy and limitations

Use your own samples and a test alias. Keep recordings, face encodings, databases and exported reports out of version control.

This academic prototype has no liveness detection. Photos, recordings or similar voices may produce false matches. The local admin routes lack access controls. Keep the Flask server on localhost and avoid using this project to protect real accounts or make attendance decisions.

## Author

**Lavanya Balaga** · B.Tech in Computer Science and Engineering  
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/lavanya-balaga-64b033319/) · [Email](mailto:balagalavanya21@gmail.com)
