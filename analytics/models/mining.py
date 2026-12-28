"""Temporal backtest and descriptive clustering using only NumPy and pandas."""
import numpy as np
import pandas as pd

KEYS = ["season", "date", "home_team", "away_team"]
LABELS = np.array(["H", "D", "A"])


def softmax(values):
    exps = np.exp(values - values.max(axis=1, keepdims=True))
    return exps / exps.sum(axis=1, keepdims=True)


def backtest(features, matches, test_season):
    """Fit regularized multinomial logistic regression on earlier seasons only."""
    data = features.merge(matches[KEYS + ["result"]], on=KEYS, validate="one_to_one")
    train = (data.season < test_season).to_numpy(dtype=bool)
    test = (data.season == test_season).to_numpy(dtype=bool)
    if not train.any() or not test.any():
        raise ValueError("Both training data and a full test season are required")
    x = data.drop(columns=KEYS + ["result"]).to_numpy(dtype=float)
    y = (data.result.to_numpy()[:, None] == LABELS).astype(float)
    mean = np.nanmean(x[train], axis=0)
    scale = np.nanstd(x[train], axis=0)
    z = np.nan_to_num((x - mean) / np.where(scale > 0, scale, 1))
    z = np.column_stack([np.ones(len(z)), z])
    weights = np.zeros((z.shape[1], 3))
    x_train, y_train = z[train], y[train]
    for _ in range(400):
        gradient = x_train.T @ (softmax(x_train @ weights) - y_train) / len(x_train)
        gradient[1:] += 0.02 * weights[1:]
        weights -= 0.15 * gradient

    predicted = softmax(z[test] @ weights)
    baseline = np.tile(y_train.mean(axis=0), (test.sum(), 1))
    output = data.loc[test, KEYS + ["result"]].copy()
    output[["p_home","p_draw","p_away"]] = predicted
    output["prediction"] = LABELS[predicted.argmax(axis=1)]
    metrics = []
    for name, p in [("softmax", predicted), ("historical_frequency", baseline)]:
        metrics.append(dict(model=name, train_matches=int(train.sum()), test_season=test_season,
                            test_matches=int(test.sum()),
                            accuracy=float((p.argmax(axis=1)==y[test].argmax(axis=1)).mean()),
                            log_loss=float(-(y[test]*np.log(p.clip(1e-12,1))).sum()/test.sum())))
    return output, pd.DataFrame(metrics)


def cluster_teams(table):
    """Group complete team-seasons by playing stats, with reproducible restarts."""
    fields = ["GF_per_game","GA_per_game","shots_per_game","on_target_per_game",
              "corners_per_game","fouls_per_game","yellow_per_game"]
    data = table.loc[table.MP == 38, ["season","team","PPG"] + fields].dropna().copy()
    if len(data) < 4:
        raise ValueError("Too few teams with full match statistics")
    x = data[fields].to_numpy(dtype=float)
    z = (x - x.mean(axis=0)) / np.maximum(x.std(axis=0), 1e-9)
    rng = np.random.default_rng(42)
    best = float("inf")
    for _ in range(12):
        centers = z[rng.choice(len(z), size=4, replace=False)]
        for _ in range(80):
            dist = ((z[:,None,:] - centers)**2).sum(axis=2)
            labels = dist.argmin(axis=1)
            new = np.array([z[labels==i].mean(0) if (labels==i).any() else centers[i]
                            for i in range(4)])
            if np.allclose(new, centers):
                break
            centers = new
        loss = ((z-centers[labels])**2).sum()
        if loss < best:
            best, assignment = loss, labels.copy()
    data["cluster"] = assignment + 1
    profiles = data.groupby("cluster")[["PPG"]+fields].mean()
    profiles["team_seasons"] = data.groupby("cluster").size()
    return data, profiles.reset_index()
