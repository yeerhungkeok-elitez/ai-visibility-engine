// ─── Types ────────────────────────────────────────────────────────────────────

export type Platform =
  | 'rankmath'
  | 'yoast'
  | 'elementor'
  | 'gutenberg'
  | 'html'
  | 'wpcode'
  | 'media-library'

export interface PlatformSteps {
  platform: Platform
  steps: string[]
}

export interface ImplementationGuide {
  fixId: string
  supported: Platform[]
  platforms: PlatformSteps[]
  beginnerTitle: string
  beginnerSteps: string[]
}

// ─── Platform display meta ─────────────────────────────────────────────────────

export const PLATFORM_META: Record<
  Platform,
  { label: string; badge: string; tw: string }
> = {
  rankmath:         { label: 'Rank Math SEO',          badge: 'RankMath',  tw: 'bg-orange-500/20 text-orange-300 border-orange-500/30' },
  yoast:            { label: 'Yoast SEO',              badge: 'Yoast',     tw: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  elementor:        { label: 'Elementor',              badge: 'Elementor', tw: 'bg-sky-500/20 text-sky-300 border-sky-500/30' },
  gutenberg:        { label: 'Gutenberg',              badge: 'Gutenberg', tw: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
  html:             { label: 'Custom HTML / Theme',    badge: 'HTML',      tw: 'bg-slate-500/20 text-slate-300 border-slate-500/30' },
  wpcode:           { label: 'WPCode / Script Manager', badge: 'WPCode',   tw: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
  'media-library':  { label: 'WordPress Media Library', badge: 'Media Lib', tw: 'bg-violet-500/20 text-violet-300 border-violet-500/30' },
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function formatBeginnerSteps(guide: ImplementationGuide): string {
  let text = `${guide.beginnerTitle}\n${'─'.repeat(60)}\n\n`
  guide.beginnerSteps.forEach((step, i) => { text += `${i + 1}. ${step}\n` })
  return text.trim()
}

export function formatFullGuide(guide: ImplementationGuide): string {
  let text = formatBeginnerSteps(guide)
  if (guide.platforms.length === 0) return text
  text += `\n\n${'─'.repeat(60)}\nPLATFORM-SPECIFIC STEPS\n${'─'.repeat(60)}\n`
  guide.platforms.forEach(p => {
    const meta = PLATFORM_META[p.platform]
    text += `\n${meta.label}\n${'·'.repeat(40)}\n`
    p.steps.forEach((s, i) => { text += `${i + 1}. ${s}\n` })
  })
  return text.trim()
}

export function formatPlatformSteps(p: PlatformSteps): string {
  const meta = PLATFORM_META[p.platform]
  let text = `${meta.label}\n${'─'.repeat(40)}\n`
  p.steps.forEach((s, i) => { text += `${i + 1}. ${s}\n` })
  return text.trim()
}

export function getGuide(fixId: string): ImplementationGuide | null {
  const g = GUIDES[fixId]
  if (!g) return null
  return { fixId, ...g }
}

// ─── Guide data ───────────────────────────────────────────────────────────────

const GUIDES: Record<string, Omit<ImplementationGuide, 'fixId'>> = {

  'seo-title': {
    supported: ['rankmath', 'yoast', 'html'],
    beginnerTitle: 'How to update your SEO page title in WordPress',
    beginnerSteps: [
      'Log in to your WordPress admin (yourwebsite.com/wp-admin)',
      'Go to Pages in the left menu and click "Edit" on the page to update',
      'Scroll down past the content editor to find the "Rank Math SEO" or "Yoast SEO" box',
      'Click "Edit Snippet" (Rank Math) or the "Google Preview" tab (Yoast)',
      'Find the "SEO Title" field — clear the existing text and paste your new title',
      'Aim for 50–60 characters — the colour bar turns green at the right length',
      'Click the blue "Update" button (top right) to save your changes',
      'Google may take 1–3 days to show the updated title in search results',
    ],
    platforms: [
      {
        platform: 'rankmath',
        steps: [
          'Edit the page in WordPress',
          'Scroll to the "Rank Math SEO" meta box below the editor',
          'Click "Edit Snippet" to open the preview panel',
          'Click inside the "SEO Title" field and clear existing content',
          'Paste your new title (aim for 50–60 characters)',
          'The character count bar turns green when the length is optimal',
          'Click "Update" to save the page',
        ],
      },
      {
        platform: 'yoast',
        steps: [
          'Edit the page in WordPress',
          'Scroll to the "Yoast SEO" meta box below the editor',
          'Click the "Google Preview" tab',
          'Click "Edit snippet" to expand the editable fields',
          'Click in the "SEO title" field and update with your new title',
          'Watch the traffic-light indicator — aim for green',
          'Click "Update" to save the page',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Open your page template file (e.g. page.php or child theme file)',
          'In the <head> section, locate: <title>Your Current Title</title>',
          'Replace the text between the title tags with your new SEO title',
          'If no <title> tag exists, add it inside <head>',
          'Save the file and refresh the page to confirm the change',
        ],
      },
    ],
  },

  'meta-description': {
    supported: ['rankmath', 'yoast', 'html'],
    beginnerTitle: 'How to add or update your meta description in WordPress',
    beginnerSteps: [
      'Log in to your WordPress admin (yourwebsite.com/wp-admin)',
      'Go to Pages and click "Edit" on the page to update',
      'Scroll down to the "Rank Math SEO" or "Yoast SEO" box',
      'Click "Edit Snippet" (Rank Math) or "Google Preview" (Yoast)',
      'Find the "Description" (Rank Math) or "Meta Description" (Yoast) field',
      'Clear the existing text and paste one of the generated descriptions',
      'Aim for 140–160 characters — the bar turns green at the right length',
      'Click "Update" to save — Google may take 1–3 days to show it',
    ],
    platforms: [
      {
        platform: 'rankmath',
        steps: [
          'Edit the page in WordPress',
          'Scroll to the "Rank Math SEO" meta box',
          'Click "Edit Snippet"',
          'Click in the "Description" field',
          'Clear existing content and paste your meta description',
          'Aim for 140–160 characters (green bar = optimal length)',
          'Click "Update" to save',
        ],
      },
      {
        platform: 'yoast',
        steps: [
          'Edit the page in WordPress',
          'Scroll to the "Yoast SEO" meta box',
          'Click "Google Preview" tab → "Edit snippet"',
          'Click in the "Meta description" field',
          'Clear existing text and paste your new meta description',
          'Watch the character count indicator — green = good length',
          'Click "Update" to save',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Open your page template or theme file',
          'In the <head> section, find: <meta name="description" content="...">',
          'Replace the content attribute value with your new meta description',
          'If this tag doesn\'t exist, add it: <meta name="description" content="Your description">',
          'Save the file and verify with browser DevTools',
        ],
      },
    ],
  },

  'h1-tag': {
    supported: ['elementor', 'gutenberg', 'html'],
    beginnerTitle: 'How to change the main heading (H1) on your page',
    beginnerSteps: [
      'Log in to your WordPress admin and open the page to edit',
      'There should be only ONE H1 per page — it\'s the strongest AEO/SEO signal',
      'If using Elementor: click "Edit with Elementor" (blue button)',
      '  → Click on the large hero/banner heading at the top of the page',
      '  → In the left panel under "Content", clear the "Title" field and type your new H1',
      '  → Confirm the HTML Tag is set to "H1" in the advanced settings',
      '  → Click "Save Changes" (bottom left of Elementor panel)',
      'If using Gutenberg (default editor):',
      '  → Click directly on the main heading block',
      '  → In the right sidebar under "Block", confirm level is set to H1',
      '  → Delete old text and type your new H1',
      '  → Click "Update" (top right)',
    ],
    platforms: [
      {
        platform: 'elementor',
        steps: [
          'Click "Edit with Elementor" on the page',
          'Click on the main heading/hero title text on the canvas',
          'In the left panel, go to the "Content" tab',
          'Clear the "Title" field and paste your new H1 text',
          'Under "Advanced" → "HTML Tag", confirm it\'s set to "h1"',
          'Click "Save Changes" at the bottom left',
          'Click "View Page" to preview the result',
        ],
      },
      {
        platform: 'gutenberg',
        steps: [
          'Open the page in the WordPress block editor',
          'Click on the main Heading block at the top',
          'In the right sidebar, confirm the "Level" is H1',
          'Delete the existing text and type or paste your new H1',
          'Click "Update" to save',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Open your page template or source HTML file',
          'Find the main heading: <h1>Your Current Heading</h1>',
          'Replace the text content with your new H1',
          'Ensure there is ONLY ONE <h1> tag on the entire page',
          'Save the file and refresh the page to confirm',
        ],
      },
    ],
  },

  'faq-section': {
    supported: ['elementor', 'gutenberg', 'html'],
    beginnerTitle: 'How to add a FAQ section to your page in WordPress',
    beginnerSteps: [
      'The FAQ section should appear near the bottom of the page, before your Contact/CTA',
      'Log in to WordPress and edit your page',
      'If using Elementor:',
      '  → Click "+" to add a new section near the bottom of the page',
      '  → In the widget panel, search for "Accordion" or "Toggle"',
      '  → Drag the Accordion widget into your new section',
      '  → Click each item to add your Question as the title and Answer as the content',
      '  → Add an H2 heading widget above the accordion: "Frequently Asked Questions"',
      '  → Style to match your brand colours',
      '  → Save Changes',
      'If using Gutenberg:',
      '  → Click "+" at the bottom to add blocks',
      '  → Add a Heading block (H2): "Frequently Asked Questions"',
      '  → For each Q&A: add an H3 Heading (the question) + Paragraph (the answer)',
      '  → Click "Update"',
      'After adding the FAQ, also add FAQ Schema markup (see the FAQ Schema fix)',
    ],
    platforms: [
      {
        platform: 'elementor',
        steps: [
          'Edit the page with Elementor',
          'Scroll to the bottom of the page canvas',
          'Click "+" to add a new full-width section',
          'In the widget panel, search for "Accordion"',
          'Drag the Accordion widget into the section',
          'Click each accordion item: set Title = Question, Content = Answer',
          'Add all Q&A items from the generated content',
          'Add a Heading widget (H2) above the accordion: "Frequently Asked Questions"',
          'Style the accordion to match brand colours (Typography → Colors)',
          'Save Changes',
        ],
      },
      {
        platform: 'gutenberg',
        steps: [
          'Open the page in the WordPress block editor',
          'Scroll to the bottom of the content area',
          'Click "+" to add a Heading block (H2): "Frequently Asked Questions"',
          'For each Q&A pair:',
          '  → Add a Heading block (H3 level) for the question',
          '  → Add a Paragraph block below it for the answer',
          'Repeat for all FAQ items from the generated content',
          'Click "Update" to publish',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Copy the generated HTML FAQ block',
          'Open your page template file in a code editor',
          'Paste the HTML before the closing </main> or before the footer section',
          'Save all files and clear any caching plugins',
          'Verify the FAQ displays correctly on the live page',
        ],
      },
    ],
  },

  'faq-schema': {
    supported: ['rankmath', 'yoast', 'wpcode', 'html'],
    beginnerTitle: 'How to add FAQ Schema markup to your WordPress page',
    beginnerSteps: [
      'FAQ Schema helps AI assistants (ChatGPT, Perplexity, Google AI) cite your answers directly',
      'Important: only add FAQ schema to pages that visibly show the FAQ content',
      'The easiest method is Rank Math (free plugin) — recommended for beginners',
      'Log in to WordPress and edit the page that has your FAQ section',
      'Scroll down to "Rank Math SEO" → click the "Schema" tab (code icon)',
      'Click "Add New Schema" → choose "FAQPage" from the list',
      'Enter each Question and Answer from your FAQ section exactly as shown on the page',
      'Click "Save" to apply the schema → then "Update" to publish the page',
      'Test your schema at: search.google.com/test/rich-results',
    ],
    platforms: [
      {
        platform: 'rankmath',
        steps: [
          'Edit the page in WordPress',
          'Scroll to the "Rank Math SEO" box',
          'Click the "Schema" tab (code/bracket icon)',
          'Click "Add New Schema"',
          'Select "FAQPage" from the schema type list',
          'Add each Question and Answer from your FAQ content',
          'Click "Save" → click "Update" for the page',
          'Verify at: search.google.com/test/rich-results',
        ],
      },
      {
        platform: 'yoast',
        steps: [
          'In the Gutenberg block editor, click "+" to add a new block',
          'Search for "Yoast FAQ" in the block search bar',
          'Add the Yoast FAQ block to your page',
          'Enter each question and answer directly in the block fields',
          'Yoast automatically generates FAQPage schema from this block',
          'Note: the Yoast FAQ block is visible on the frontend — style it to match your page',
          'Click "Update" to save and publish',
        ],
      },
      {
        platform: 'wpcode',
        steps: [
          'Install the free "WPCode" plugin: Plugins → Add New → search "WPCode" → Install → Activate',
          'Go to Code Snippets → Add Snippet',
          'Choose "Custom Code" and name it e.g. "FAQ Schema — Services Page"',
          'Set Code Type to "HTML / JavaScript"',
          'Paste the generated JSON-LD script into the code field',
          'Under "Insertion", choose "Page Specific" and enter the page URL',
          'Toggle the snippet to "Active" → click "Save Snippet"',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Copy the generated <script type="application/ld+json"> block',
          'Open your page template file (page.php or relevant theme file)',
          'Paste the script block inside the <head> section, before </head>',
          'Save and test at: search.google.com/test/rich-results',
        ],
      },
    ],
  },

  'organization-schema': {
    supported: ['rankmath', 'yoast', 'wpcode', 'html'],
    beginnerTitle: 'How to add Organization Schema to your entire website',
    beginnerSteps: [
      'Organization Schema tells AI engines who you are as a business — it should be sitewide',
      'You only need to set this up ONCE — not per page',
      'Recommended method: Rank Math or Yoast SEO plugin',
      'Using Rank Math (recommended):',
      '  → Go to WordPress Admin → Rank Math (left menu)',
      '  → Click "Titles & Meta" → "Local SEO" tab',
      '  → Set Knowledge Graph type to "Organization"',
      '  → Fill in: Business Name, URL, Logo URL, Description, Social Profiles',
      '  → Click "Save Changes" — Rank Math injects schema on every page automatically',
      'Using Yoast:',
      '  → Admin → Yoast SEO → Settings → Site Representation',
      '  → Select "Organisation" → fill in name, logo, social profiles → Save',
      'After saving, test at: search.google.com/test/rich-results',
    ],
    platforms: [
      {
        platform: 'rankmath',
        steps: [
          'Go to WordPress Admin → Rank Math (left sidebar)',
          'Click "Titles & Meta" → open the "Local SEO" tab',
          'Set "Knowledge Graph" type to "Organization"',
          'Fill in: Organization Name, URL, Logo URL, Description',
          'Add all social profile URLs (LinkedIn, Facebook, Twitter, etc.)',
          'Click "Save Changes"',
          'Rank Math injects this schema on every page automatically',
        ],
      },
      {
        platform: 'yoast',
        steps: [
          'Go to WordPress Admin → Yoast SEO',
          'Click "Settings" → "Site Representation"',
          'Select "Organisation" (not "Person")',
          'Fill in: Organization name, logo, description',
          'Add social profiles in the "Social Profiles" tab',
          'Click "Save Changes"',
          'Yoast injects this schema sitewide automatically',
        ],
      },
      {
        platform: 'wpcode',
        steps: [
          'Install WPCode: Plugins → Add New → "WPCode" → Install → Activate',
          'Go to Code Snippets → Add Snippet → Custom Code',
          'Name it "Organization Schema — Sitewide"',
          'Set Code Type to "HTML / JavaScript"',
          'Paste the generated JSON-LD Organization schema',
          'Under "Insertion", choose "Site Wide Header"',
          'Toggle to "Active" → click "Save Snippet"',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Open your theme\'s header.php (or child theme header file)',
          'Paste the generated <script type="application/ld+json"> block inside <head>',
          'Save the file — this adds the schema to every page on the site',
          'Use a child theme to prevent losing changes on theme updates',
          'Test at: search.google.com/test/rich-results',
        ],
      },
    ],
  },

  'service-schema': {
    supported: ['rankmath', 'wpcode', 'elementor', 'html'],
    beginnerTitle: 'How to add Service Schema to your service pages in WordPress',
    beginnerSteps: [
      'Service Schema is added per page — add it to each of your main service pages',
      'Recommended method: Rank Math Schema (free) per page',
      'Log in to WordPress and edit your service page',
      'Scroll to "Rank Math SEO" → click the "Schema" tab',
      'Click "Add New Schema" → select "Service" or "ProfessionalService"',
      'Fill in: Service Name, Description, URL, Provider (your company name)',
      'Optionally add: Area Served, Service Type',
      'Click "Save" → then "Update" the page',
      'Repeat for each main service page on your website',
      'Test each page at: search.google.com/test/rich-results',
    ],
    platforms: [
      {
        platform: 'rankmath',
        steps: [
          'Edit the service page in WordPress',
          'Scroll to "Rank Math SEO" → click "Schema" tab',
          'Click "Add New Schema"',
          'Select "Service" from the schema type dropdown',
          'Fill in: Service name, Description, URL, Provider name',
          'Optionally add: Area Served, Offer details',
          'Click "Save" → click "Update" for the page',
        ],
      },
      {
        platform: 'wpcode',
        steps: [
          'Go to WPCode → Add Snippet → Custom Code',
          'Name it "Service Schema — [Page Name]"',
          'Paste the generated JSON-LD service schema',
          'Under "Insertion": choose "Page Specific" and enter the service page URL',
          'Toggle Active → Save Snippet',
          'Repeat for each service page with a customised schema',
        ],
      },
      {
        platform: 'elementor',
        steps: [
          'Edit the service page with Elementor',
          'Click the Settings gear icon at the bottom left of the Elementor panel',
          'Go to "Custom Code" tab (requires Elementor Pro)',
          'Click "Add Code" → choose "Head" as placement',
          'Paste the generated JSON-LD schema → Save',
          'If you don\'t have Elementor Pro, use WPCode instead',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Open the service page template or page HTML file',
          'Paste the <script type="application/ld+json"> block in the <head> section',
          'Only add this to the specific service page, not sitewide',
          'Save and test with: search.google.com/test/rich-results',
        ],
      },
    ],
  },

  'alt-text': {
    supported: ['media-library', 'elementor', 'gutenberg'],
    beginnerTitle: 'How to add missing alt text to images in WordPress',
    beginnerSteps: [
      'Alt text describes images to AI engines and screen readers — it directly affects AEO visibility',
      'Best method: update alt text in the WordPress Media Library',
      'Go to WordPress Admin → Media → Library',
      'Switch to "List View" to see all images at once',
      'Click on an image with missing alt text',
      'Find the "Alt Text" field on the right side panel',
      'Type a brief, natural description of what the image shows',
      '  → Good: "Team meeting in Singapore office with 5 staff members"',
      '  → Bad: "img001" or "photo"',
      'Click outside the field — it saves automatically',
      'Repeat for all images flagged as missing alt text (prioritise hero, product, and team images)',
      'Tip: adding alt text in the Media Library updates it across ALL uses of that image',
    ],
    platforms: [
      {
        platform: 'media-library',
        steps: [
          'Go to WordPress Admin → Media → Library',
          'Switch to "List View" for faster editing',
          'Click on an image that needs alt text',
          'Find the "Alt Text" field in the right panel',
          'Type a descriptive phrase (10–125 characters)',
          'Click outside the field to save automatically',
          'Go through all images flagged as missing alt text',
          'Priority order: hero images → product/service images → team photos → infographics',
        ],
      },
      {
        platform: 'elementor',
        steps: [
          'Edit the page with Elementor',
          'Click on an Image widget that needs alt text',
          'In the left panel, go to the "Content" tab',
          'Find the Image section → look for the "Alt" field',
          'Type your descriptive alt text',
          'Click "Save Changes"',
          'Repeat for each image widget on the page',
        ],
      },
      {
        platform: 'gutenberg',
        steps: [
          'Edit the page in WordPress block editor',
          'Click on an Image block',
          'In the right sidebar, find "Image settings"',
          'Find the "Alt text (alternative text)" field',
          'Add a descriptive alt text for the image',
          'Click "Update" when all images are updated',
        ],
      },
    ],
  },

  'content-expansion': {
    supported: ['elementor', 'gutenberg', 'html'],
    beginnerTitle: 'How to add more content to a thin page in WordPress',
    beginnerSteps: [
      'Pages with fewer than 500 words are considered thin content by AI search engines',
      'Use the generated outline to add meaningful, useful content — don\'t just pad with words',
      'If using Elementor:',
      '  → Edit with Elementor → click on the main content text area',
      '  → Add a new Text Editor widget below the existing content',
      '  → Add a Heading widget (H2) for each new section from the outline',
      '  → Write 2–4 paragraphs per section',
      '  → Save Changes',
      'If using Gutenberg:',
      '  → Edit the page → click "+" to add blocks between existing content',
      '  → Add Heading blocks (H2) for each new section',
      '  → Add Paragraph blocks with your written content',
      '  → Click "Update"',
      'Target: 700–1,000 words for service/landing pages',
      'Best content to add: answers to common customer questions, process explanations, FAQs',
    ],
    platforms: [
      {
        platform: 'elementor',
        steps: [
          'Edit the page with Elementor',
          'Identify where to insert new content (usually after intro, before CTA)',
          'Click "+" to add a new section',
          'Add a "Heading" widget (H2) for each section from the generated outline',
          'Add a "Text Editor" widget below each heading',
          'Write 2–4 paragraphs of relevant content per section',
          'Keep formatting consistent with the existing page style',
          'Save Changes when complete',
        ],
      },
      {
        platform: 'gutenberg',
        steps: [
          'Open the page in the block editor',
          'Click between existing blocks to insert new content',
          'Add a Heading block (H2 level) for each new section from the outline',
          'Add Paragraph blocks below each heading with your content',
          'Use the drag handle (6 dots icon) to reorder sections if needed',
          'Preview the page before clicking "Update"',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Open your page template or HTML file',
          'Identify the main <main> or <article> content area',
          'Add new <section> elements with <h2> headings and <p> paragraphs',
          'Follow the generated content outline for section structure',
          'Save and clear your caching plugin',
        ],
      },
    ],
  },

  'case-studies': {
    supported: ['elementor', 'gutenberg', 'html'],
    beginnerTitle: 'How to add case studies to your WordPress website',
    beginnerSteps: [
      'Case studies are powerful trust signals — AI tools frequently cite real-world results',
      'Decide where to add them: on service pages (quick win) OR a dedicated Case Studies page',
      'Option 1 — On service pages:',
      '  → Edit your main service page',
      '  → Scroll past the main content',
      '  → Add a section titled "Client Results" or "Success Stories"',
      '  → Add 1–2 case study summaries using the generated templates',
      'Option 2 — Dedicated Case Studies page (recommended):',
      '  → Pages → Add New → title it "Case Studies" or "Client Results"',
      '  → Add it to your navigation: Appearance → Menus → add the page',
      '  → Use the generated card templates as the page layout',
      'Fill in REAL client details — use initials or "A Singapore retail client" if anonymising',
      'Always include: the problem, your solution, and a measurable result (% improvement, time saved)',
    ],
    platforms: [
      {
        platform: 'elementor',
        steps: [
          'Edit the page (or create a new Case Studies page) with Elementor',
          'Add a new section where case studies should appear',
          'Choose a 2–3 column layout for a card grid',
          'Use the "Image Box" or "Card" widget for each case study',
          'For each card: client name/logo, headline, short description, key result metric',
          'Style with a card border/background (box shadow, rounded corners)',
          'Optionally link each card to a full case study page',
          'Save Changes',
        ],
      },
      {
        platform: 'gutenberg',
        steps: [
          'Edit the page or create a new Case Studies page',
          'Add a Columns block (2–3 columns) for the card grid',
          'In each column: add Image, Heading (H3 — client name), and Paragraph (summary)',
          'Add a List or Paragraph block for the key results',
          'Use the Group block to add a background colour/border to each card',
          'Click "Update" when done',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Copy the generated HTML card template',
          'Paste it into your page template or HTML file',
          'Replace all placeholder text with real client information',
          'Duplicate the card HTML for each additional case study',
          'Add CSS grid/flexbox styling for the card layout',
          'Save and clear your caching plugin',
        ],
      },
    ],
  },

  'homepage-rewrite': {
    supported: ['elementor', 'gutenberg', 'html'],
    beginnerTitle: 'How to update your homepage copy in WordPress',
    beginnerSteps: [
      'Start with the hero section — it\'s the highest-impact area on your homepage',
      'If using Elementor:',
      '  → Go to Pages → Home → click "Edit with Elementor"',
      '  → Click on the hero headline → update to your new H1',
      '  → Click on the subheadline → update with your new description',
      '  → Click on the CTA button → update the button text',
      '  → Scroll down and update each content section',
      '  → Click "Save Changes" (bottom left)',
      'If using Gutenberg:',
      '  → Edit the Home page',
      '  → Click on each Heading and Paragraph block → update the text',
      '  → Click "Update" to publish',
      'Always preview on both desktop and mobile before publishing',
      'Don\'t change everything at once — update hero first, preview, then proceed to other sections',
    ],
    platforms: [
      {
        platform: 'elementor',
        steps: [
          'Edit the Home page with Elementor',
          'Click on the hero/banner area at the top',
          'Update the main Heading widget with your new H1',
          'Update the subheadline/description Paragraph or Text Editor widget',
          'Update the primary Button widget text and confirm the link is correct',
          'Scroll down and update each service, trust, and CTA section',
          'Save Changes → preview on desktop and mobile',
        ],
      },
      {
        platform: 'gutenberg',
        steps: [
          'Edit the Home page in WordPress',
          'Click on the main Heading block (H1) and update the text',
          'Click on paragraph blocks and update the descriptions',
          'Click on Button blocks and update the CTA text and link',
          'Scroll through the full page and update all text blocks',
          'Preview before clicking "Update"',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Open your homepage template (front-page.php or index.php)',
          'Find the hero section HTML',
          'Update the <h1> content, <p> descriptions, and <a>/<button> CTA text',
          'Update all content sections throughout the page',
          'Save and clear your cache',
        ],
      },
    ],
  },

  'about-page-rewrite': {
    supported: ['elementor', 'gutenberg', 'html'],
    beginnerTitle: 'How to strengthen your About page with trust signals',
    beginnerSteps: [
      'Your About page builds trust with both visitors and AI search engines — treat it as a priority page',
      'Key elements to add: team photos with names, client logos, certifications/awards, and testimonials',
      'If using Elementor:',
      '  → Edit the About page with Elementor',
      '  → Add new sections for: Team, Client Logos, Certifications, Testimonials',
      '  → Use Image Box widgets for team member cards (photo + name + role)',
      '  → Use an Image Carousel or Gallery for client logos',
      '  → Use the Testimonial widget for client quotes',
      '  → Save Changes',
      'If using Gutenberg:',
      '  → Edit the About page',
      '  → Add Columns blocks for team grid and logo grid',
      '  → Add Blockquote blocks for testimonials',
      '  → Click "Update"',
      'Add sections one at a time — preview each before publishing',
    ],
    platforms: [
      {
        platform: 'elementor',
        steps: [
          'Edit the About page with Elementor',
          'Update the main heading and company introduction copy',
          'Add a "Team" section: use Image Box widget per team member (photo, name, title)',
          'Add a "Why Choose Us" or "Our Story" section with key milestones',
          'Add a client logos row: use Image Carousel or Gallery widget',
          'Add a Testimonials section using the Testimonial widget',
          'Add certifications/awards as image badges or an Icon List',
          'Save Changes and preview on mobile',
        ],
      },
      {
        platform: 'gutenberg',
        steps: [
          'Edit the About page',
          'Add Heading (H2) + Paragraph blocks for each new trust section',
          'For team: use a Columns block → add Image + Heading (name) + Paragraph (role) per column',
          'For client logos: use a Gallery block or row of Image blocks',
          'For testimonials: use a Quote or Blockquote block',
          'For certifications: add Image block + Text block describing the credential',
          'Click "Update" when done',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Open your About page template',
          'Add <section> elements for each trust section: team, clients, testimonials, certifications',
          'Structure team members: <img> photo + <h3> name + <p> role title',
          'Add client logos in a <div class="logo-grid"> with <img> tags',
          'Add testimonials in <blockquote> elements with cite attributes',
          'Save and clear cache',
        ],
      },
    ],
  },

  'cta-rewrite': {
    supported: ['elementor', 'gutenberg', 'html'],
    beginnerTitle: 'How to update your call-to-action (CTA) buttons in WordPress',
    beginnerSteps: [
      'Your CTA is the most important conversion element — update the above-the-fold CTA first',
      'If using Elementor:',
      '  → Edit with Elementor → click on your existing CTA button',
      '  → In the Content tab on the left, update "Button Text" with your new copy',
      '  → Verify the "Link" field still points to the correct destination',
      '  → Click "Save Changes"',
      'If using Gutenberg:',
      '  → Click on your Button block',
      '  → Click directly on the button text and type the new copy',
      '  → In the toolbar, confirm the link is still correct',
      '  → Click "Update"',
      'After updating: always test the button link to confirm it still works',
      'Priority: update the hero/top CTA first, then secondary CTAs lower on the page',
    ],
    platforms: [
      {
        platform: 'elementor',
        steps: [
          'Edit the page with Elementor',
          'Click on the Button widget',
          'In the left panel, "Content" tab: update the "Button Text" field',
          'Check the "Link" field — update the URL if the destination has changed',
          'In the "Style" tab: confirm the button has high contrast and is visually prominent',
          'Save Changes',
          'Repeat for secondary CTA buttons further down the page',
        ],
      },
      {
        platform: 'gutenberg',
        steps: [
          'Edit the page in the block editor',
          'Click on the Button block to select it',
          'Click directly on the button text — it becomes editable',
          'Type your new CTA copy',
          'In the block toolbar, click the link icon to verify the destination URL',
          'Click "Update" to save',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Find your CTA in the HTML: <a href="..." class="btn">Old Text</a> or <button>Old Text</button>',
          'Replace the text content between the tags with your new CTA copy',
          'Verify the href attribute has the correct destination URL',
          'Save and clear your caching plugin',
        ],
      },
    ],
  },

  'internal-links': {
    supported: ['elementor', 'gutenberg', 'html'],
    beginnerTitle: 'How to add internal links to your WordPress pages',
    beginnerSteps: [
      'Internal links help AI engines map your content structure and boost page authority',
      'Add links naturally in existing paragraphs — use descriptive anchor text, not "click here"',
      'If using Elementor:',
      '  → Edit with Elementor → click on a Text Editor widget',
      '  → Highlight the anchor text phrase in the text editor',
      '  → Click the chain link icon in the toolbar',
      '  → Paste the destination page URL → click "Apply"',
      'If using Gutenberg:',
      '  → Click on a Paragraph block → highlight the anchor text',
      '  → Click the link icon in the block toolbar (or press Ctrl+K)',
      '  → Search for the target page by name or paste the URL → press Enter',
      'Add 3–5 internal links per page, pointing to related content',
      'Use descriptive anchor text like "our CRM integration services" not "click here"',
    ],
    platforms: [
      {
        platform: 'elementor',
        steps: [
          'Edit the page with Elementor',
          'Click on a Text Editor widget containing relevant paragraph content',
          'Highlight the word or phrase you want to use as the link anchor',
          'Click the chain link icon in the text editor toolbar',
          'Paste the destination page URL',
          'Click "Apply" to insert the link',
          'Repeat for each internal link recommendation',
          'Save Changes',
        ],
      },
      {
        platform: 'gutenberg',
        steps: [
          'Edit the page in block editor',
          'Click on a Paragraph block where you want to add a link',
          'Highlight the anchor text phrase',
          'Click the link icon in the floating toolbar (or press Ctrl+K)',
          'Search for the target page by name or paste the URL',
          'Press Enter to confirm the link',
          'Repeat for each recommended internal link',
          'Click "Update"',
        ],
      },
      {
        platform: 'html',
        steps: [
          'Open the page HTML in your code editor',
          'Find the paragraph where you want to add the link',
          'Wrap the anchor text: <a href="/target-page/">your anchor text</a>',
          'Use relative URLs for internal links (e.g. /about/ not the full URL)',
          'Save and clear your caching plugin',
        ],
      },
    ],
  },

  'linkedin-description': {
    supported: [],
    beginnerTitle: 'How to update your LinkedIn Company Page',
    beginnerSteps: [
      'Log in to LinkedIn and navigate to your Company Page',
      'Click the "Edit" (pencil) icon at the top right of your company page',
      'Scroll to the "About" section',
      'Clear the existing description and paste your new AI-optimised text',
      'Click "Save" to apply the changes',
      'Also update these fields for better AI entity recognition:',
      '  → Company Website URL: your full homepage URL',
      '  → Industry: the most relevant category',
      '  → Specialties: add 3–5 keywords matching your main services',
      '  → Company Size and Founded year',
      'Consistency tip: your LinkedIn description should echo your homepage messaging',
    ],
    platforms: [],
  },

  'directory-listing': {
    supported: [],
    beginnerTitle: 'How to update your business directory listings for AI search',
    beginnerSteps: [
      'Consistent NAP (Name, Address, Phone) across directories helps AI search verify your business entity',
      'Start with Google Business Profile — it has the most impact:',
      '  → Go to business.google.com → select your listing',
      '  → Update: Business Name (exact), Description (use generated copy), Categories, Website URL',
      '  → Add photos: storefront, team, products/services',
      '  → Click "Save"',
      'Other priority platforms to update (use the same description on each):',
      '  → Bing Places for Business (bingplaces.com)',
      '  → Facebook Business Page (About section)',
      '  → Yelp, Foursquare, industry-specific directories',
      'Key rules for directory consistency:',
      '  → Use the EXACT same business name everywhere',
      '  → Use the SAME address format (don\'t abbreviate differently)',
      '  → Use the SAME phone number format',
      '  → Use the SAME website URL',
      'Keep a simple spreadsheet of all directories listing your business',
    ],
    platforms: [],
  },
}
