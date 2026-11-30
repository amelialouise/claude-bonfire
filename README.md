# Bonfire

A Claude Code mod that shows the prompt cache as a dark fantasy bonfire.

- **Bonfire Lit / The flame wanes… / The Bonfire Has Faded**: whether the main conversation's prompt cache is still warm, from when the last request that read or wrote the cache was sent plus its lifetime (5 minutes, or 1 hour when the API reports 1-hour cache writes).
- **Countdown** until it expires, refreshed twice a second.
- **Souls held**: input tokens of the last response and their share of the model's context window, with a gauge.

A coloured line joins the terminal status line; other surfaces get a plain-text status line. `/bonfire` opens a side pane with a larger animated flame.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install bonfire --marketplace amelialouise/claude-bonfire
```

Answer `y` to add the marketplace, then pick a scope (user scope makes it available in every project). Type `/bonfire` to open the side pane.

## Which numbers are exact

- **Time the cache was last touched**: exact, recorded when each main-conversation request is sent.
- **Cache lifetime**: exact once the API reports 5-minute or 1-hour cache writes; until then 5 minutes is assumed (the pane says which).
- **Countdown / warm or cold**: an estimate. The server can evict early, and background requests (subagents) can keep the cache warm without the mod seeing them.
- **Souls held**: the exact input-token count the API reported for the last response; the next request will be a little larger.
- **Share of the context window**: that count over the model's window, as Claude Code reports it.

## Development

```
claude --plugin-dir /path/to/claude-bonfire
claude plugin validate .
claude plugin test .
```

## License

MIT
