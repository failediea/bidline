# Bidline

[Try Bidline on your phone](https://failediea.github.io/bidline/) · [Watch the 29-second glasses demo](https://failediea.github.io/bidline/demo.html)

Bidline is a read-only Coinbase Exchange exit watch for Even Realities G2. A seller sets a quantity, fee estimate and minimum USD proceeds on the companion screen. The lens watches for enough bids to cover the full quantity. Swipe to adjust the floor by 10% or tap for depth, price impact and quote age.

## Ask by voice
Hold the G2 touchpad while Bidline is open, wait for “Listening”, and say “What would I get for twelve SOL?” The lens displays the requested size, coin and estimated proceeds after fees. You can also tap for details and swipe up to ask. On a phone or computer select **Ask by voice** and allow microphone access.

The release catalog has 399 Coinbase USD markets selected from online products on November 26, 2026. Each quote uses the current bid book. Say an amount followed by the name or ticker, such as “zero point two five bitcoin”. For unusual tickers, spell the letters or use phonetic spelling such as “sierra oscar lima”. Recognition works in English and accuracy varies by pronunciation. The companion also accepts typed requests.

The speech recognizer runs on the companion device. The first voice request downloads a 42 MB model. Glasses audio arrives from the Even Hub microphone as 16 kHz mono signed PCM. Voice requests end after an utterance or a nine-second timeout. A successful request updates the watched quantity and market while preserving the target and fee.

## Run
Use Node 22.12+ and npm. Run `npm ci`, then `npm run dev`. Open the local URL printed by Vite for the companion. In another terminal run `npx evenhub-simulator http://127.0.0.1:5173` (adjust the port if necessary). Build with `npm run build` for the local relay version. For the portable glasses version run `npm run glasses` and package with `npx evenhub pack app.json dist -o Bidline.ehpk`. Run `npm test` for the order-book tests.

## Calculation
The app reads the public Coinbase Exchange level-2 order book for the selected Coinbase USD market every eight seconds while open. It walks bids from highest to lowest until the quantity is filled and deducts the selected percentage fee from gross USD proceeds. Price impact compares the volume-weighted fill to the best bid. The fee is an editable assumption. The app suppresses the estimate when depth is insufficient, the feed fails or the exchange timestamp is over 25 seconds old. Actual fills and fees may differ. Settings stay on the device. No API keys, accounts, orders or wallets are required.

## Heads Up submission
Track: Exchanges & Stocks. Integration: Coinbase Exchange.

A ticker can show the right price and still give a seller the wrong idea about what their position is worth. Bidline answers one question on Even G2: would the bids available right now clear my minimum after fees? The wearer gets the answer at a glance and can inspect the underlying depth with one tap. Swipe down in that view to save a timestamped estimate. The lens shows how subsequent estimates differ for the same market, quantity and fee. The saved quote is also available on the companion.

The accompanying simulator recording shows a live 5 ETH estimate, two downward swipes that move the floor from $10,000 to $8,100, a tap to inspect the quote, and a swipe to save it for comparison. The threshold changes are user inputs. The order book is live. Tested using the official Even Hub simulator on Windows.


## Build provenance
Bidline's user interface, bid-depth calculations, controls, tests, quote relay and demo were created during the November 23–29 build window with AI coding assistance. Pre-existing components include Coinbase Exchange's public API, the Even Hub SDK and simulator, Vite, Node.js and FFmpeg. Bridge initialization and input handling follow the official Even Hub minimal example.

## Ask by voice
Hold the G2 touchpad while Bidline is open, wait for “Listening”, and say “What would I get for twelve SOL?” The lens displays the requested size, coin and estimated proceeds after fees. You can also tap for details and swipe up to ask. On a phone or computer select **Ask by voice** and allow microphone access.

The release catalog has 399 Coinbase USD markets selected from online products on November 26, 2026. Each quote uses the current bid book. Say an amount followed by the name or ticker, such as “zero point two five bitcoin”. For unusual tickers, spell the letters or use phonetic spelling such as “sierra oscar lima”. Recognition works in English and accuracy varies by pronunciation. The companion also accepts typed requests.

The speech recognizer runs on the companion device. The first voice request downloads a 42 MB model. Glasses audio arrives from the Even Hub microphone as 16 kHz mono signed PCM. Voice requests end after an utterance or a nine-second timeout. A successful request updates the watched quantity and market while preserving the target and fee.

## Running the demo
The source archive includes Bidline-demo.mp4 and the standalone Bidline.ehpk. The development server and Vite preview use a same-origin quote relay. It supports the catalogued Coinbase USD markets, shares recent requests and preserves exchange timestamps. The portable G2 package reads the allowlisted Coinbase endpoint directly so it works independently of that server.

Open Bidline.html in a modern browser for the live companion without installing anything. Its Save current quote button works with the live order book. The glasses controls appear in the simulator recording. To recreate the standalone page, run npm run glasses followed by node standalone.mjs.


