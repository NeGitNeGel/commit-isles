# Commit Isles

Your GitHub contribution graph as living islands, for your profile README.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/night.svg">
  <img alt="An example year drawn as four islands with forests, peaks, houses, a lighthouse and a whale" src="assets/day.svg">
</picture>

This is an invented example year. A busy year grows into one long island, a quiet one stays mostly sea. There is a sunset version too:

![The same example year at sunset](assets/sunset.svg)

**[Type your username and see yours](https://negitnegel.github.io/commit-isles/)**, no install needed.

## Reading the map

| You see | It means |
| --- | --- |
| Ground | One tile is one day. More contributions raise it from sand to grass, forest, rock and snow |
| Open sea | Days without contributions |
| Tree and grass colours | The season on that date |
| House | Seven days in a row |
| Lighthouse | The last day of your longest streak. Its beam turns at night |
| Flag | Your best day |
| Whale | The middle of your longest break, if it lasted a week or more |
| Tent or buoy | Today. The tent goes up once you contribute |

## Put it on your profile

1. In the repository named after you (`YOUR_USERNAME/YOUR_USERNAME`), save this as `.github/workflows/isles.yml`:

   ```yaml
   name: Isles
   on:
     schedule:
       - cron: '17 3 * * *'
     workflow_dispatch:
   permissions:
     contents: write
   jobs:
     draw:
       runs-on: ubuntu-latest
       steps:
         - uses: NeGitNeGel/commit-isles@v1
         - name: Publish to the isles branch
           working-directory: isles
           env:
             TOKEN: ${{ github.token }}
           run: |
             git init -q -b isles
             git add .
             git -c user.name=github-actions[bot] -c user.email=41898282+github-actions[bot]@users.noreply.github.com commit -qm "Redraw isles"
             git push -qf "https://x-access-token:$TOKEN@github.com/$GITHUB_REPOSITORY" isles
   ```

2. Open the Actions tab, pick **Isles** and press **Run workflow** once. After that it redraws every night.

3. Add this to your `README.md`, with your username in place of every `YOUR_USERNAME`:

   ```html
   <picture>
     <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/isles/night.svg">
     <img alt="My GitHub contributions drawn as islands" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/isles/day.svg">
   </picture>
   ```

The pictures live alone on a separate `isles` branch that is replaced each night, so your profile's history stays clean.

### Options

| Input | Default | |
| --- | --- | --- |
| `user` | repository owner | Whose year to draw |
| `themes` | `all` | Any of `day`, `sunset`, `night`, separated by commas |
| `hemisphere` | `north` | `south` moves winter to June |
| `animate` | `true` | `false` writes a still picture |
| `out` | `isles` | Folder for the SVG files |
| `token` | the workflow's token | Used to read contributions |

## From the command line

Needs Node.js 24.2 or newer, and either a `GITHUB_TOKEN` or a [GitHub CLI](https://cli.github.com) login.

```sh
git clone https://github.com/NeGitNeGel/commit-isles
cd commit-isles
node src/cli.js YOUR_USERNAME
```

This writes `day.svg`, `sunset.svg` and `night.svg` to the current folder. Add `--help` for the options.

## From JavaScript

`render` is a pure function that takes days and returns an SVG string. It runs in Node and in the browser.

```js
import { render } from 'commit-isles';

const svg = render([{ date: '2026-12-24', count: 5 }], { user: 'octocat', theme: 'night' });
```

## Good to know

- There are no dependencies, and the SVG contains no scripts.
- Motion stops for people who ask their system for reduced motion.
- Height is relative to your own year, so two people's islands cannot be compared by height.
- A busy year makes a picture of about 140 KB before compression.
- The Action and the command line tool use only GitHub's official API. The website uses [github-contributions-api](https://github.com/grubersjoe/github-contributions-api), a separate public service, because the official API needs a token.
- This is an independent project. It is not affiliated with or endorsed by GitHub.

## Contributing

Run the tests with `npm test`. New themes are a few lines in [`src/themes.js`](src/themes.js), and new sprites go in [`src/sprites.js`](src/sprites.js).

## License

[MIT](LICENSE)
