// Edit this file to change your projects. The order here is the order of the list view (it follows your slide deck).
// - image: cover thumbnail for the void (leave it out to hide a project from the void; it still shows in the list)
// - w / h: size of that thumbnail in the void at 100% zoom
// - slot: position in the repeating tile (0-9)
// - images: everything shown in the pop-up, in order (.jpg / .png / .gif, or .mp4 / .webm / .mov for video)
// - desc: the description shown under the year; points: optional extra lines under it
// - caption: text under the thumbnail in the void ('' = none). Defaults to the title.
var P = 'assets/projects/';
window.PROJECTS = [
  { slug: 'luminary', title: 'Luminary', year: 2026, slot: 3, w: 124, h: 270,
    image: P + 'luminary/01-home.png',
    images: [P + 'luminary/01-home.png', P + 'luminary/02-listening.png', P + 'luminary/03-museum-profile.png', P + 'luminary/04-label-text.png', P + 'luminary/05-process.png', P + 'luminary/06-user-journey.jpg'],
    desc: 'App designed with accessibility in mind to provide visually impaired people with better museum experiences. Includes a library of audio guides from diverse sources, as well as an AI scan option. WCAG AAA compliant.' },

  { slug: 'phantomise', title: 'Phantomise', year: 2026, slot: 1, w: 290, h: 118,
    image: P + 'phantomise/01-wordmark.png',
    images: [P + 'phantomise/01-wordmark.png', P + 'phantomise/02-selfie.gif', P + 'phantomise/03-tutorial.gif', P + 'phantomise/04-loading.gif', P + 'phantomise/05-final.png', P + 'phantomise/06-tutorial-screen.png'],
    desc: 'AI-powered internal experience allowing new employees to generate stylized headshots with a selfie.',
    points: [
      'Independently executed design, development, and delivery process end-to-end within a week',
      'Incorporated elements of Phantom’s branding to keep the tool within the brand world: wordmark, logo, “ph” phrases during the loading screen',
      'Personified the Phantom ghost as an assistant throughout to create an inviting, approachable experience',
      'Since Phantomise is used as an onboarding experience to provide new employees with a Phantom headshot, I wanted to represent that last step of becoming fully “Phantom” visually: a pixelated, scattered phantom which slowly mends itself to the full Phantom as the final output loads',
      'Vibecoded using Google AI Studio'
    ] },

  { slug: 'phantom-labs', title: 'Phantom Labs', year: 2026, slot: 6, w: 270, h: 175,
    image: P + 'phantom-labs/01-machine.jpg',
    images: [P + 'phantom-labs/01-machine.jpg'],
    desc: 'Digital interface concept for an AI-powered responsive merchandise tool which allows users to generate custom Phantom-themed merch through microinteractions with the “machine”.' },

  { slug: 'phantom-launch-calendar', title: 'Phantom Launch Calendar', year: 2026, slot: 0, w: 150, h: 255, caption: 'Launch Calendar',
    image: P + 'phantom-launch-calendar/01-calendar.png',
    images: [P + 'phantom-launch-calendar/01-calendar.png', P + 'phantom-launch-calendar/02-week.png', P + 'phantom-launch-calendar/03-demo.mp4'],
    desc: 'Internal launch calendar to showcase launch dates and timelines across the agency. Prototyped with Gemini, collaborated with engineers to launch into active development.',
    points: [
      'Phantom-specific categorisation, time zone adjustment',
      'Color psychology behind those chosen for types of events: colors “heating up” as closer to launch',
      'Blue associated with calm: internal critiques should be a safe space to work out any issues',
      'Purple reminiscent of authority, professional nature of client meetings',
      'Yellow softer precursor to orange, signifying an official launch',
      'Launches in an orange to align with original colour scheme and excitement for a launch. Similar to red to evoke importance, but not as intense',
      'Customized week view, focused event view'
    ] },

  { slug: 'phantom-bloom', title: 'Phantom Bloom', year: 2026, slot: 4, w: 280, h: 156,
    image: P + 'phantom-bloom/01.jpg',
    images: [P + 'phantom-bloom/01.jpg', P + 'phantom-bloom/02.jpg', P + 'phantom-bloom/03.jpg', P + 'phantom-bloom/04.jpg'],
    desc: 'Designed Phantom-themed merchandise using traditional techniques. Photographed local flower market to visualize end result in context.' },

  { slug: 'trebellar-rebrand', title: 'Trebellar Rebrand', year: 2026, slot: 5, w: 280, h: 163,
    image: P + 'trebellar-rebrand/01-overview.jpg',
    images: [P + 'trebellar-rebrand/01-overview.jpg', P + 'trebellar-rebrand/02-outside.jpg', P + 'trebellar-rebrand/03-inside.jpg', P + 'trebellar-rebrand/04-location.jpg', P + 'trebellar-rebrand/05-frame.jpg'],
    desc: 'Designed assets aligning with new visual identity: simplified mock-ups of the product to improve clarity for the general user, proposed wireframes for the site home page, and a welcome brochure for the Customer Advisory Board.' },

  { slug: 'paris-cafe-artist-book', title: 'Paris Café Artist Book', year: 2024, slot: 2, w: 240, h: 170,
    image: P + 'paris-cafe-artist-book/01-cover.jpg',
    images: [P + 'paris-cafe-artist-book/01-cover.jpg', P + 'paris-cafe-artist-book/02-DMS05358.jpg', P + 'paris-cafe-artist-book/03-DMS05382.jpg', P + 'paris-cafe-artist-book/04-DMS05390.jpg', P + 'paris-cafe-artist-book/05-DMS05395.jpg', P + 'paris-cafe-artist-book/06-DMS05413.jpg', P + 'paris-cafe-artist-book/07-DMS05370.jpg'],
    desc: 'Visually representing my experience in Paris cafés through a mixed-media artist book.' },

  { slug: 'urban-green-spaces-zine', title: 'Urban Green Spaces Zine', year: 2025, slot: 7, w: 150, h: 213, caption: 'Urban Green Spaces',
    image: P + 'urban-green-spaces-zine/01.jpg',
    images: ['01', '02', '03', '04', '05', '06', '07'].map(function (n) { return P + 'urban-green-spaces-zine/' + n + '.jpg'; }),
    desc: 'Researched how more-than-human and participatory design can help build greener cities. Incorporated linocuts representing London’s Speakers’ Corner.' },

  { slug: 'i-feel-like-dancing', title: 'I Feel Like Dancing', year: 2026, slot: 8, w: 280, h: 157,
    image: P + 'i-feel-like-dancing/00-still.jpg',
    images: [P + 'i-feel-like-dancing/01-film.mp4'],
    desc: 'Short film completed in a weekend. Established creative direction, produced, filmed, and edited. Representing the feeling of being trapped and also of being free.' },

  { slug: 'woven-poster', title: 'Woven Poster', year: 2026, slot: 9, w: 130, h: 201,
    image: P + 'woven-poster/01-poster.jpg',
    images: [P + 'woven-poster/01-poster.jpg'] }
];
