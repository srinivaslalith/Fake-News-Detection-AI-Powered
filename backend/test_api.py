import requests

resp = requests.post("http://127.0.0.1:8000/analyze_text", json={"text": "Breaking: Aliens have landed on Earth and are controlling governments."})
print(resp.json())
