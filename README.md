# Concert tickets in a WhatsApp-style chat, earlier build

The earlier copy of `sakia-tickets`, kept archived rather than deleted. The flow is the same; the difference is the styling and the size of the seat map script.

## What it is

- `index.html` and `app.js`: the chat flow from first message to confirmed ticket.
- `seats3d.js`: the seat map in three.js, with `three.min.js` committed alongside it.
- `qr.js` and `qr-utf8.js`: the QR code on the ticket.
- This copy uses WhatsApp's own colour scheme, green header and all, where `sakia-tickets` uses a custom palette.
- Everything runs in the browser. Nothing is sent anywhere.

## What is simulated

- Every concert, price, seat and booking is invented. No ticketing system is involved and no ticket is real.
- The seat map is a schematic hall, not the venue's actual seating.
- The chat is a page that looks like WhatsApp, not the WhatsApp API.

## What it is not

- Not delivered work for the venue, and not affiliated with it.
- No tests.
- Does not persist anything, take payment, or issue a real ticket.

Live page: https://mohamed-oda245.github.io/sakia-tickets-demo/
