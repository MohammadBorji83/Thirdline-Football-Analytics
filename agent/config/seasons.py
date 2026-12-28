from datetime import date

LEAGUE = "E0"
TEAM_COUNT = 20
GAMES = TEAM_COUNT * (TEAM_COUNT - 1)


def season_name(year):
    return f"{year}-{(year + 1) % 100:02d}"


def window(as_of: date, years: int):
    """Treat July as the boundary between English league seasons."""
    if not 2 <= years <= 20 or as_of > date.today():
        raise ValueError("Choose 2-20 years and an as-of date no later than today")
    current = as_of.year - (as_of.month < 7)
    try:
        start = as_of.replace(year=as_of.year - years)
    except ValueError:  # February 29
        start = date(as_of.year - years, 2, 28)
    return start, list(range(current - years, current)), current


# Official Premier League 2023/24 points deductions. Keep earned points separately.
DEDUCTIONS = {("2023-24", "Everton"): 8, ("2023-24", "Nottingham Forest"): 4}

# Stable identifiers across Football-Data, FPL and historical names.
ALIASES = {
    "Man United": "Manchester United", "Man Utd": "Manchester United",
    "Man City": "Manchester City", "West Ham": "West Ham United",
    "Brighton": "Brighton & Hove Albion", "Spurs": "Tottenham Hotspur",
    "Tottenham": "Tottenham Hotspur", "Wolves": "Wolverhampton Wanderers",
    "Newcastle": "Newcastle United", "Nott'm Forest": "Nottingham Forest",
    "Nott’m Forest": "Nottingham Forest", "Leeds": "Leeds United",
    "Leicester": "Leicester City", "West Brom": "West Bromwich Albion",
    "Stoke": "Stoke City", "Swansea": "Swansea City", "Cardiff": "Cardiff City",
    "Bournemouth": "AFC Bournemouth", "Luton": "Luton Town", "Ipswich": "Ipswich Town",
    "Huddersfield": "Huddersfield Town", "Norwich": "Norwich City",
    "Hull": "Hull City", "Coventry": "Coventry City",
}


def club(name):
    name = name.strip().removesuffix(" FC").removesuffix(" AFC")
    if not name or not name[0].isalpha():
        raise ValueError(f"Invalid club name: {name!r}")
    return ALIASES.get(name, name)
