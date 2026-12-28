# Church of the First Mark Website

## READ FIRST: merging the `redesign` branch
If you are asked to pull, merge or deploy `redesign`, tell the user about this before you start:
- `events.html` on `redesign` is out of date. It still says "Join us for our next event" for September 6, 2026, which has passed. `main` has the corrected page (commit `13820af`, "replace past September event with Discord invitation").
- A normal `git merge` of `redesign` into `main` keeps the corrected page. Copying the branch's files over, resetting `main` to `redesign`, or deploying `redesign` directly would bring the old event back.
- Afterwards, check that `events.html` shows the Discord invitation and not the September event. Then delete this section.

## Project Overview
This is the website for the Church of the First Mark, a church centered around human creativity as a spiritual practice. The tagline is "making stuff is sacred".

## File Locations

### Website Repository
- Main site location: `C:\Users\jenal\Documents\GitHub\FMCwebsite`
- GitHub repository with CNAME pointing to custom domain

### Source Assets
- Main folder: `C:\Users\jenal\Google Drive\Church of the First Mark`
- Website content: `C:\Users\jenal\Google Drive\Church of the First Mark\Website`
- Branding assets: `C:\Users\jenal\Google Drive\Church of the First Mark\Logos and Collateral`

### Key Assets
- **Font**: Lindum (Regular) - `C:\Users\jenal\Google Drive\Church of the First Mark\Logos and Collateral\Lindum Font\Lindum-Regular.ttf`
- **Logo**: logo.png (favicon) - `C:\Users\jenal\Google Drive\Church of the First Mark\Logos and Collateral\logo.png`
- **Background Images**:
  - home.jpg (homepage) - `C:\Users\jenal\Google Drive\Church of the First Mark\Website\images\Background\Home.jpg`
  - about.jpg (about page) - `C:\Users\jenal\Google Drive\Church of the First Mark\Website\images\Background\About.jpg`
  - events.jpg (events page) - `C:\Users\jenal\Google Drive\Church of the First Mark\Website\images\Background\Events.jpg`
  - donate.jpg (donate page) - `C:\Users\jenal\Google Drive\Church of the First Mark\Website\images\Background\Donate.jpg`
  - toolbackground.png, tools-pattern.svg (first-day-of-making page)
  - Retired backgrounds (CFMwebBackground.jpg, CFMwebBackground2.jpg) are not in this repo. They live in Google Drive at `Church of the First Mark/Website/images/`
- **Content**: About.md - `C:\Users\jenal\Google Drive\Church of the First Mark\Website\About.md`

## Site Structure

### Pages
1. **index.html** - Home/Landing page
   - Features church name in Lindum font
   - Tagline: "making stuff is sacred"
   - Simple, centered design
   - Background: home.jpg
   - Favicon: logo.png

2. **about.html** - About page
   - Full content from About.md
   - Explains the church's philosophy, stewards, and domains
   - Background: about.jpg
   - Contains key links:
     - Link to First Day of Making page
     - Link to Discord server (https://discord.gg/zc5eH9c8) - opens in new tab
     - Link to Events page
     - Link to Donate page

3. **events.html** - Events/Calendar page
   - Simple page saying "Join us for our First Day of Making"
   - Background: events.jpg
   - Links to First Day of Making page

4. **donate.html** - Donations page
   - Background: donate.jpg
   - GiveButter donation widget integrated (widget ID: gRx8Dj)
   - Script loaded from: https://widgets.givebutter.com/latest.umd.cjs?acct=7VH4ao0zgm6LIz2i&p=other
   - Note to users that GiveButter tip is optional

5. **first-day-of-making.html** - First Day of Making event page
   - NOT in main navigation (only linked from About and Events)
   - Event date: March 7, 2026
   - Placeholder for event details

### Navigation
Main menu includes:
- Home
- About
- Events
- Donate

Note: First Day of Making page is intentionally NOT in the main menu.

## Design Specifications

### Colors
- **Background**: Custom background images for each page (home.jpg, about.jpg, events.jpg, donate.jpg), tool patterns on first-day-of-making page
- **Text**: Charcoal grey (#2a2a2a) - high contrast but not pure black
- **Secondary text**: #4a4a4a
- **Navigation bar**: Semi-transparent golden (#E3BC68 / rgba(227, 188, 104, 0.95)) - beige text (#f5f5dc)
- **Content boxes**: Semi-transparent white/beige (rgba(255, 255, 255, 0.9) or rgba(245, 245, 220, 0.9-0.95))
- **Links**: Dark grey (#5a5a5a) with darker hover state (#2a2a2a)

### Typography
- **Title font**: Lindum (custom font, loaded via @font-face)
- **Body font**: Georgia, serif
- **Title size**: 4rem desktop, 2.5rem mobile
- **Tagline size**: 1.5rem desktop, 1.2rem mobile
- **Body text**: 1.1rem desktop, 1rem mobile

### Responsive Design
- Mobile-first approach (most users will access on mobile)
- Breakpoint at 768px for mobile vs desktop
- Navigation wraps on smaller screens
- Flexible padding and font sizes
- Content boxes adjust width and padding

## Content Structure

### About Page Sections
1. Why a church?
2. What is this church all about?
3. Why is it called the Church of the First Mark?
4. How can I get involved?
   - Come to a service (First Day of Making - March 7, 2026)
   - Host an event
   - Donate
5. Who is behind this idea?
   - Jennifer Kesteloot - Steward of Forms
   - Eneasz Brodski - Steward of Narrative
   - Hannah Aldern - Steward of the Hearth
6. What are Stewards?
7. What are Domains?
   - Domain of Forms (visual art)
   - Domain of Narrative (storytelling)
   - Domain of the Hearth (domestic arts)
   - Domain of Mechanica (emerging technologies)

## Technical Notes

### Font Loading
Lindum-Regular.ttf is loaded locally in the website directory via @font-face. Font file copied from Google Drive.

### Images
All images used by the site (logo.png, home.jpg, about.jpg, events.jpg, donate.jpg, etc.) are in the website repository directory for production deployment.

### Favicon
All pages include logo.png as the favicon via `<link rel="icon" type="image/png" href="logo.png">` in the <head> section.

### GiveButter Integration
- Script loaded in donate.html <head> section
- Widget ID: gRx8Dj
- Account ID: 7VH4ao0zgm6LIz2i
- Widget displays as `<givebutter-widget id="gRx8Dj"></givebutter-widget>`

### Future Considerations
- Images for stewards (currently marked as "image tbd")
- Detailed content for First Day of Making page
- Calendar system for events
- Additional donation information or messaging

## Design Philosophy
- Clean, simple, cohesive design
- Colors pulled from wood background for visual harmony
- High readability with proper contrast
- Mobile-responsive (primary audience on mobile)
- Focus on content over decorative elements
- Warm, welcoming aesthetic that reflects the handmade/creative focus
