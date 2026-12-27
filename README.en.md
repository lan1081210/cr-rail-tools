# CR Rail Print Desk

[中文](README.md)

A fully offline HTML toolkit for printing railway graphics. Open `index.html` to use it.

## Features

### Train Ticket Generator
- Form on the left, live preview on the right
- Three ticket types: blue reimbursement receipt, blue 5th-gen magnetic ticket and red 3rd-gen soft ticket, each with its own draft
- Initial field values are randomized on every load
- Blue 5th-gen and red 3rd-gen tickets follow the layout of Train Ticket Stub Generator 3.0.11, using its base images and fonts (SimHei / SimSun / STXinwei)
- The blue reimbursement receipt follows the reference site's layout
- Fields: ticket ID, red ID, ticket office, origin, destination, train, date, time, price, seat type, coach, seat, passenger name, ID number, custom seat type, gate
- Identity badges (adult / student / child / military / disabled), discount and payment (WeChat / Alipay / cash / bank card / custom), drawn as circled marks on the ticket
- More settings: ID type, ticket note, two message lines, omit ID, show full ID, window number, serial, TMIS, channel, office, settlement date, 21-character display code
- Style config: receipt supports trapezoid tabs, wear effect and strength, background opacity, QR content and digit font (TicketScan / TicketFigures / TicketRoman); blue and red tickets support QR content
- Front and back preview with click-to-fullscreen
- Duplex printing and PNG export (receipt 876×539, blue 1890×1190, red 1890×1190)

### Train Displays
- 10 display templates: exterior displays, dot-matrix screens, coach guide, interior message screens and speed displays
- Editable fields per template: train, coach, row range, Chinese/English text, clock, speed, temperature, durations
- Auto English route text and Chinese/English looping
- Pause / resume, replay, fullscreen, bezel toggle
- Export current frame as PNG

### Train Plaques
- 10 templates: Standard, Relay 1–7, LED 1, LED 2
- Standard: origin–destination pair with central emblem and up to 3 train number lines
- Relay 1: a start–end pair on each side with train numbers in the middle
- Relay 2 / 3: double station names on one side (left on 2, right on 3)
- Relay 4 / 6: three stations with two emblems, four stations with three emblems
- Relay 5: two stations around the train numbers, merged pinyin band below
- Relay 7: three stations with two train number groups
- LED 1 / 2: dot-matrix style with coach number, train number and two text lines
- Class bands in 27 colours (direct / express / fast / tourist / ordinary / slow / extra / commuter / work) plus custom, class text split around the emblem
- 14 emblem styles, automatic pinyin for station names
- Options: flush pinyin band, narrow pinyin band, condensed double-name font, train number under station, swap station and pinyin band, extra train number, class text above station
- LED plaques support two-digit coach numbers and marquee scrolling for long text
- Export 3600 px wide PNG
