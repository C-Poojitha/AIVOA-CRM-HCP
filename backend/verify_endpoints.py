import requests
import json

BASE_URL = "http://127.0.0.1:8000/api"

def run_tests():
    print("=== STARTING CRM HCP API ENDPOINT VERIFICATION ===\n")

    # 1. Test GET /hcps/
    print("1. Testing GET /hcps/ ...")
    res = requests.get(f"{BASE_URL}/hcps/")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    hcps = res.json()
    print(f"   [SUCCESS] Loaded {len(hcps)} HCPs.")
    for h in hcps[:3]:
         print(f"     - {h['name']} ({h['specialty']})")

    # 2. Test GET /hcps/1
    print("\n2. Testing GET /hcps/1 ...")
    res = requests.get(f"{BASE_URL}/hcps/1")
    assert res.status_code == 200
    hcp = res.json()
    assert hcp["id"] == 1
    print(f"   [SUCCESS] Loaded Dr. {hcp['name']} successfully.")

    # 3. Test GET /interactions/hcp/1
    print("\n3. Testing GET /interactions/hcp/1 ...")
    res = requests.get(f"{BASE_URL}/interactions/hcp/1")
    assert res.status_code == 200
    history = res.json()
    print(f"   [SUCCESS] Loaded {len(history)} past interactions.")

    # 4. Test POST /chat with active context (Retrieving history)
    print("\n4. Testing /chat timeline retrieval with active context...")
    payload = {
        "message": "Can you fetch the past interaction history timeline for this doctor?",
        "history": [],
        "hcp_id": 1
    }
    res = requests.post(f"{BASE_URL}/chat", json=payload)
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    data = res.json()
    print("   [SUCCESS] Agent response:")
    print(f"     \"{data['response']}\"")
    print(f"     Sentiment Detected: {data['sentiment_detected']}")

    # 5. Test POST /chat - Direct Summarize bypass
    print("\n5. Testing /chat direct summarizer bypass (should not insert DB log)...")
    res_before = requests.get(f"{BASE_URL}/interactions/hcp/1").json()
    
    payload = {
        "message": 'Summarize this clinical discussion detail: "Visited Dr. Jenkins today. She was happy with the trial results but concerned about pricing. Overall positive feedback."',
        "history": [],
        "hcp_id": 1
    }
    res = requests.post(f"{BASE_URL}/chat", json=payload)
    assert res.status_code == 200
    data = res.json()
    
    res_after = requests.get(f"{BASE_URL}/interactions/hcp/1").json()
    assert len(res_before) == len(res_after), "Direct summarize should NOT insert a log into the database!"
    print("   [SUCCESS] Direct summarization succeeded without side-effects (no DB insertion).")
    print(f"     Summary: {data['response']}")
    print(f"     Sentiment Detected: {data['sentiment_detected']}")

    # 6. Test POST /chat - Log interaction via tool call
    print("\n6. Testing /chat logging interaction via tool call...")
    payload = {
        "message": "Log a phone call with Dr. Sarah Jenkins today. She was highly impressed and positive about Cardiox.",
        "history": [],
        "hcp_id": 1
    }
    res = requests.post(f"{BASE_URL}/chat", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["sentiment_detected"] == "Positive", f"Expected Positive, got {data['sentiment_detected']}"
    
    # Confirm DB log was added
    res_after_log = requests.get(f"{BASE_URL}/interactions/hcp/1").json()
    assert len(res_after_log) == len(res_after) + 1, "Expected interaction to be inserted into database!"
    print("   [SUCCESS] Logged interaction successfully via tool call.")
    print(f"     Agent Response: \"{data['response']}\"")
    print(f"     Sentiment Detected: {data['sentiment_detected']}")

    # 7. Test POST /chat - Create follow-up task via tool call
    print("\n7. Testing /chat task scheduling via tool call...")
    tasks_before = requests.get(f"{BASE_URL}/tasks/").json()
    payload = {
        "message": "Schedule a follow-up task 'Deliver brochures' due on 2026-07-20.",
        "history": [],
        "hcp_id": 1
    }
    res = requests.post(f"{BASE_URL}/chat", json=payload)
    assert res.status_code == 200
    data = res.json()
    
    # Confirm task was added
    tasks_after = requests.get(f"{BASE_URL}/tasks/").json()
    assert len(tasks_after) == len(tasks_before) + 1, "Expected task to be scheduled in DB!"
    print("   [SUCCESS] Scheduled task successfully via tool call.")
    print(f"     Agent Response: \"{data['response']}\"")

    print("\n=== ALL BACKEND ENDPOINTS AND MOCK TOOL CALLS VERIFIED SUCCESSFULLY ===")

if __name__ == "__main__":
    run_tests()
