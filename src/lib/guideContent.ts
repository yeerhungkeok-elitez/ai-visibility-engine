import type { PriorityFix } from '@/types'

export interface GuideContent {
  whatIsWrong: string
  whyItMatters: string
  affectedPages: string
  steps: string[]
  autoFixNote: string
  copyableContent?: string
  expectedImpact: string
}

const GUIDE_MAP: Record<string, GuideContent> = {
  f1: {
    whatIsWrong:
      'Your website has no FAQPage structured data (JSON-LD schema). AI assistants like ChatGPT, Gemini, and Perplexity actively scan for FAQ schema to extract direct answers and surface them in AI overviews and featured snippets.',
    whyItMatters:
      'FAQPage schema is the single highest-leverage AEO action available. Without it, AI engines cannot reliably extract your Q&A content — they will cite competitors who have implemented it instead. Google AI Mode uses FAQ schema as a primary signal for "helpful content" eligibility.',
    affectedPages: 'Homepage, service pages, top blog posts',
    steps: [
      'List the 5–10 most common questions your customers actually ask',
      'Write clear, direct answers (2–4 sentences each)',
      'Add a visible FAQ section to your homepage and each service page',
      'Add FAQPage JSON-LD schema inside a <script type="application/ld+json"> tag in each page\'s <head>',
      'Test the schema using Google\'s Rich Results Test (search.google.com/test/rich-results)',
      'Submit updated pages via Google Search Console for re-indexing',
    ],
    autoFixNote:
      'Go to the Website Audit page → expand any FAQ-related issue → click "Generate Fix" to get ready-to-paste FAQPage JSON-LD code tailored to your company and industry.',
    copyableContent: `{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What services do you offer?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "[Replace with your answer — 2-4 sentences]"
      }
    },
    {
      "@type": "Question",
      "name": "How much does it cost?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "[Replace with your pricing or contact info]"
      }
    },
    {
      "@type": "Question",
      "name": "How do I get started?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "[Replace with your onboarding steps]"
      }
    }
  ]
}`,
    expectedImpact:
      'Up to +12 points on AI Readiness Score. FAQ schema is cited by AI overviews 3–5× more often than unstructured content. This is the fastest path to appearing in Perplexity and Google AI Mode answers.',
  },

  f2: {
    whatIsWrong:
      'Your website lacks a properly structured Brand Entity page (About page) with consistent NAP data (Name, Address, Phone) and Organization JSON-LD schema with sameAs identity links. AI systems cannot reliably identify or verify your brand without these.',
    whyItMatters:
      'LLMs and AI search engines build entity understanding from About pages with structured data. A well-structured About page with Organization schema and sameAs links to LinkedIn, Crunchbase, and Wikidata anchors your brand in the AI knowledge graph — making it citeable across platforms.',
    affectedPages: 'yourwebsite.com/about (or homepage if no About page exists)',
    steps: [
      'Create a /about page if none exists, or significantly improve the existing one',
      'Include: exact legal company name, founding year, mission statement, full address, services offered, and key leadership names',
      'Add a consistent phone number and email address (matching exactly what\'s on Google Business Profile)',
      'Add profile links: LinkedIn company page, Crunchbase, Facebook, and any industry directories',
      'Add Organization JSON-LD schema (see copyable code below) inside the page <head>',
      'Claim and verify your Google Business Profile at business.google.com',
      'Create a Wikidata item for your company at wikidata.org and add its QID to your sameAs array',
    ],
    autoFixNote:
      'Go to the Website Audit page → expand any Entity Clarity issue → click "Generate Fix" to get a complete Organization JSON-LD schema and About page copy template pre-filled with your company details.',
    copyableContent: `{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "[Your Exact Company Name]",
  "url": "[https://yourwebsite.com]",
  "logo": "[https://yourwebsite.com/logo.png]",
  "foundingDate": "[YEAR]",
  "description": "[1-2 sentence company description]",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "[Street Address]",
    "addressLocality": "[City]",
    "addressRegion": "[State/Region]",
    "postalCode": "[Postal Code]",
    "addressCountry": "[2-letter country code, e.g. SG]"
  },
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "[+1-XXX-XXX-XXXX]",
    "contactType": "customer service"
  },
  "sameAs": [
    "https://linkedin.com/company/[your-company-slug]",
    "https://crunchbase.com/organization/[your-company]",
    "https://facebook.com/[your-page]"
  ]
}`,
    expectedImpact:
      'Up to +11 points on AI Readiness Score. Brands with complete Organization schema and sameAs links are 4× more likely to appear in AI knowledge panels and Gemini Business summaries.',
  },

  f3: {
    whatIsWrong:
      'Your core service pages average under 400 words of content. Large Language Models favor authoritative, comprehensive content when deciding what to cite. Thin pages are consistently skipped in favor of competitors with more detailed, structured content.',
    whyItMatters:
      'Content depth is a primary AEO ranking signal. AI engines look for pages that fully cover a topic: definitions, use cases, comparisons, FAQs, and outcomes. Pages under 400 words rarely qualify for AI citation. Perplexity and ChatGPT both favor sources with complete, well-structured topic coverage.',
    affectedPages: 'yourwebsite.com/services and all service sub-pages',
    steps: [
      'Check word counts on each service page (paste text into wordcounter.net)',
      'Identify the 3–5 most important service pages to expand first',
      'Expand each page to at least 800 words using this structure:',
      '  H2: What is [service name]?',
      '  H2: How does [your brand] deliver [service]?',
      '  H2: Who needs [service]? (describe your ideal client)',
      '  H2: [Your Brand] vs alternatives (honest comparison)',
      '  H2: Key benefits and outcomes (use specific numbers)',
      '  H2: Frequently asked questions (add FAQPage schema here)',
      'Include at least 5 real FAQ items with FAQPage JSON-LD schema',
      'Add one case study or client result with specific metrics',
    ],
    autoFixNote:
      'Go to the Website Audit page → expand any Content Depth issue → click "Generate Fix" to get AI-generated service page copy outlines for your specific industry.',
    expectedImpact:
      'Up to +10 points on AI Readiness Score. Comprehensive 800+ word service pages are cited by Perplexity and ChatGPT significantly more than thin pages. This is especially important for "best [service] in [city]" queries.',
  },

  f4: {
    whatIsWrong:
      'Your page headings use declarative phrasing ("Our Services", "About Us", "How It Works") instead of interrogative phrasing ("What services do we offer?", "Who are we?", "How does it work?"). AI engines match user question queries to page headings.',
    whyItMatters:
      'AI assistants answer natural-language questions by matching them to headings on indexed pages. When your H2/H3 headings are written as questions, they directly match how users query ChatGPT and Gemini — dramatically increasing your chance of citation. This is the fastest copy-level fix with measurable AEO impact.',
    affectedPages: 'Homepage, service pages, blog posts, About page',
    steps: [
      'Open each key page and list all H2 and H3 headings',
      'Rewrite declarative headings as questions:',
      '  "Our Services" → "What services do we offer?"',
      '  "About Us" → "Who is [Company Name] and what do we do?"',
      '  "How It Works" → "How does [service] work, step by step?"',
      '  "Benefits" → "What are the key benefits of [service]?"',
      'Use natural question patterns: Who, What, How, Why, When, Where',
      'Ensure each question heading has a clear, direct answer in the paragraph below it',
      'Add FAQPage schema to the top Q&A blocks on each page',
      'Update internal links to reflect any heading changes',
    ],
    autoFixNote:
      'Go to the Website Audit page → expand any AEO Content Structure issue → click "Generate Fix" to get suggested Q&A heading rewrites for your service category.',
    expectedImpact:
      'Up to +8 points on AI Readiness Score. Question-format headings increase AI citation eligibility by 2–3×. This change can typically be implemented in a single content editing session.',
  },

  f5: {
    whatIsWrong:
      'Your website has step-by-step process content (e.g., "How we work", "Our process") but no HowTo JSON-LD structured data wrapping those steps. HowTo schema tells AI engines exactly how your process works, enabling rich results and increasing AI overview inclusion.',
    whyItMatters:
      'HowTo schema unlocks rich results in Google AI Mode and helps Perplexity cite your procedural content with source attribution. It is especially powerful for service businesses that describe multi-step processes — and it signals procedural authority to all major LLMs.',
    affectedPages: 'Process pages, "How it works" pages, onboarding pages',
    steps: [
      'Identify all pages with numbered step content ("Step 1", "Step 2", etc.)',
      'Ensure each step has a clear name and a description (1–3 sentences)',
      'Add HowTo JSON-LD schema wrapping the full process (see copyable code below)',
      'Include a totalTime field (e.g., "PT30M" for 30 minutes, "P7D" for 7 days)',
      'Optionally add image URLs for each step to further enhance rich results',
      'Test with Google\'s Rich Results Test tool',
      'Submit the page via Google Search Console',
    ],
    autoFixNote:
      'Go to the Website Audit page → expand any Schema Readiness issue → click "Generate Fix" to get HowTo schema code pre-structured for your process flow.',
    copyableContent: `{
  "@context": "https://schema.org",
  "@type": "HowTo",
  "name": "How to [describe what this process achieves]",
  "description": "[1-2 sentence summary of the process and outcome]",
  "totalTime": "PT30M",
  "step": [
    {
      "@type": "HowToStep",
      "position": 1,
      "name": "Step 1: [Step Name]",
      "text": "[Clear description of what happens in this step — 1-3 sentences]"
    },
    {
      "@type": "HowToStep",
      "position": 2,
      "name": "Step 2: [Step Name]",
      "text": "[Clear description of what happens in this step]"
    },
    {
      "@type": "HowToStep",
      "position": 3,
      "name": "Step 3: [Step Name]",
      "text": "[Clear description of what happens in this step]"
    }
  ]
}`,
    expectedImpact:
      'Up to +7 points on AI Readiness Score. HowTo schema enables rich results and increases Perplexity citation rate for procedural content by an estimated 2×.',
  },
}

export function getGuideContent(fix: PriorityFix): GuideContent | null {
  return GUIDE_MAP[fix.id] ?? null
}
