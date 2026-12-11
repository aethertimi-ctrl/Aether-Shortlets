# Aether Stays

A managed shortlet booking platform foundation for Nigeria, currently being prepared for its verified property inventory in Lagos, Nigeria.

## Current project status

The public site is intentionally showing an inventory-preparation state. The previous demonstration listings, fictional host profiles, reviews, nightly rates and stock property photos have been removed from the live data source. No property is advertised as available until its details have been supplied and approved.

Property photography is not required for this first stage. Verified listings can be published with a clean, image-free presentation and photos can be added later.

## Business model

- Aether Stays manages the properties listed on the platform.
- Guests submit booking requests; a request is not an automatic confirmed reservation.
- Initial launch market: Lagos, Nigeria.
- Planned priority areas: Lekki Phase 1, Victoria Island, Ikoyi, Oniru, Ikeja GRA and Chevron/Lekki.
- These are target coverage areas, not confirmed property addresses or available listings.
- Expansion to other Nigerian cities and international markets can follow later.
- Payment processing is a later phase and is not represented as active.

## Technical stack

- Plain HTML, CSS and JavaScript.
- No build step or framework.
- Designed for static hosting while the booking and availability backend is planned.

## Project structure

```
index.html        page shell and SEO metadata
css/styles.css    design tokens, responsive layout and themes
css/enhance.css   visual enhancement layer: aurora, depth, bento hover, motion
js/data.js        verified property inventory (currently empty)
js/app.js         application rendering and interaction logic
js/enhance.js     progressive enhancement: headline reveal, scroll reveal, spotlight
assets/           Aether Stays brand assets
favicon.svg       browser-tab icon
```

## Next implementation stages

1. Add approved property details (no photos required): title, location, property type, guest capacity, bedrooms, bathrooms, rates, fees, amenities, house rules and booking conditions.
2. Confirm official business contact channels and enquiry routing.
3. Add a secure booking-request and availability-management backend.
4. Add an admin workflow for Aether Stays to manage its own inventory and requests.
5. Add payment processing only after booking rules and payment provider details are confirmed.
6. Apply the final client brand name, logo and visual identity after the platform build is approved.

## Important production note

The static site alone cannot securely manage live availability, prevent double bookings, authenticate administrators or process payments. Those capabilities require a backend and must be implemented and tested before accepting live reservations or money.
