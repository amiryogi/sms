---
id: admin-id-cards
title: Printing student ID cards
roles: [ADMIN, SUPER_ADMIN]
modules: [students]
routes: [/admin/id-cards]
guides: []
status: published
aliases: [id card, identity card, student id, student card, print id card, परिचय पत्र, परिचयपत्र, आइडी कार्ड, id card banaune, id card print]
verifiedAgainst: [frontend/src/pages/admin/IdCards.jsx, frontend/src/components/idcard/IdCard.jsx, frontend/src/components/idcard/IdCardSheet.jsx, backend/src/controllers/idCard.controller.js]
verifiedOn: 2026-12-08
---
# Printing student ID cards

## Purpose
Print an ID card for every student in a class or section, at the standard bank-card size
(85.6 × 54 mm), ten to an A4 page, ready to cut out and put in a card holder.

## Who can use it
Administrators.

## Where to find it
Left menu → **People** → **ID cards** (`/admin/id-cards`).

## Steps
1. Choose the **Class**, and a **Section** if you want only one section.
2. Check the cards on screen. A note says how many students have no photo.
3. Click the print button at the top (it reads, for example, **Print 32 cards**). In the print dialog, turn on **Background graphics** so the colour band
   prints, and keep the scale at 100% so the cards come out at the right size.
4. Cut along the dashed lines.

## What is on a card
The school's logo, name and colour; the student's photo, name, class and section, roll number,
admission number, date of birth (in BS), blood group and emergency contact; "Valid until" the end
of the current academic year; and a line for the principal's signature. A detail that is not
recorded is left off the card, not filled in.

## Adding photos
A student with no photo gets an empty **Photo** box to glue a photo into. To print the photo
instead, open **Students**, edit the student and upload a photo, then print again.

## Common mistakes
- No colour band on paper: **Background graphics** was off in the print dialog.
- Cards a little too small or too large: the print dialog was set to "Fit to page" instead of 100%.
- A student missing: only students enrolled in the class for the current academic year are
  printed. Check the student's class on **Students**.
