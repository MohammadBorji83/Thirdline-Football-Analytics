import requests


def fetch_matches(season="2024-25", league="en.1"):
    url = f"https://raw.githubusercontent.com/openfootball/football.json/master/{season}/{league}.json"

    try:
        response = requests.get(url, timeout=15)
        response.raise_for_status()

        data = response.json()

        if not isinstance(data, dict) or "matches" not in data:
            raise ValueError("Expected a response containing matches")
        return data["matches"]

    except requests.exceptions.RequestException as error:
        print(f"Error fetching data: {error}")
        return None


if __name__ == "__main__":
    matches = fetch_matches()

    if matches is not None:
        print(f"Total matches: {len(matches)}")
        print(matches[0])
