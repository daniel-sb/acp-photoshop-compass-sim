// Rewritten non-SIM items (MCQ, TF, MULTI, MATCH, FITB) for Domain 1, in our own words. Loaded before app.js.
// Same entry format and statuses as rewrites-d1.js. Fields replace the original ones per kind:
// mcq/tf/multi: options + correctIndices; match: pairs (each right side distinct); fitb: sentence with |n| + blanks.
// US spelling, to match the exam.
(window.ACP_REWRITES ||= []).push(
  // ---------- Pre-assessment ----------
  {
    id: "d1n-aspect-ratio",
    uids: ["d1_s01_q1_469379"],
    status: "draft",
    fields: {
      name: "Keep Proportions When Scaling",
      promptHtml: "<p>A designer scales a product photo down to fit a web banner. What must stay locked so the product does not look stretched or squashed?</p>",
      options: ["Resolution (ppi)", "Color mode", "Aspect ratio", "Bit depth"],
      correctIndices: [2],
      helpIntro: "Aspect ratio is the width compared with the height. If width and height change by different amounts, the image is distorted.",
    },
  },
  {
    id: "d1n-vector-pixels",
    uids: ["d1_s01_q2_469328"],
    status: "draft",
    fields: {
      name: "Vectors and Pixels",
      promptHtml: "<p>A vector logo is built from a grid of colored pixels.</p>",
      options: ["False", "True"],
      correctIndices: [0],
      helpIntro: "Vector art is described by paths and math, so it stays sharp at any size. Raster images are the ones built from pixels.",
    },
  },
  {
    id: "d1n-public-domain",
    uids: ["d1_s01_q3_469285"],
    status: "draft",
    fields: {
      name: "Public Domain",
      promptHtml: "<p>A designer wants to use a painting from 1890. The painter died more than a century ago. Which term describes the painting's copyright status?</p>",
      options: ["Creative Commons BY", "Public domain", "Work for hire", "Fair use"],
      correctIndices: [1],
      helpIntro: "A work enters the public domain when its copyright has expired or the owner has given up the rights. Anyone may then use it without permission. The term depends on the country: in Indonesia, copyright on a painting lasts for the painter's life plus 70 years.",
    },
  },
  {
    id: "d1n-audience-factors",
    uids: ["d1_s01_q4_469265"],
    status: "draft",
    fields: {
      name: "Audience Factors",
      promptHtml: "<p>A health clinic wants a poster for elderly patients in a neighborhood where several languages are spoken. Which three audience factors should shape the design? Choose three answers.</p>",
      options: ["The readers' age", "The printer's paper stock", "The readers' vision or hearing needs", "The designer's favorite typeface", "The readers' languages and cultural background"],
      correctIndices: [0, 2, 4],
      helpIntro: "Audience factors describe the people who will use the design: age, culture, language and accessibility needs. Paper, budget and tools are project factors, not audience factors.",
    },
  },
  {
    id: "d1n-color-readability",
    uids: ["d1_s01_q5_469196"],
    status: "draft",
    fields: {
      name: "Choosing Colors",
      promptHtml: "<p>What should guide the color choices in a public information poster?</p>",
      options: [
        "Using as many colors as possible to grab attention",
        "Matching the colors to the designer's personal style",
        "Using red and green alone to show good and bad",
        "Keeping text and key content easy to read and see, including for color-blind viewers",
      ],
      correctIndices: [3],
      helpIntro: "Color should support reading. Many color-blind viewers cannot tell red from green, so do not let that pair carry meaning on its own, and keep strong contrast between text and background.",
    },
  },
  {
    id: "d1n-project-scope",
    uids: ["d1_s01_q6_469403"],
    status: "draft",
    fields: {
      name: "Project Scope",
      promptHtml: "<p>What does a project scope define?</p>",
      options: [
        "The first rough sketch of a design",
        "The agreed work, deliverables, deadlines and limits of a project",
        "A request to change work that was already agreed",
        "The colors and fonts a brand must use",
      ],
      correctIndices: [1],
      helpIntro: "A clear scope keeps a project on time and on budget. Work outside it should go through a change order.",
    },
  },

  // ---------- Lesson term matching ----------
  {
    id: "d1n-terms-audience",
    uids: ["d1_s02_q1_471428"],
    status: "draft",
    fields: {
      name: "Audience and Project Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "Designing so people with vision, hearing or motor needs can still use the result", right: "Accessibility" },
        { left: "Facts about an audience such as age, income, education and location", right: "Demographics" },
        { left: "The specific group of people a design is made for", right: "Target Audience" },
        { left: "A formal request, agreed by both sides, to change the project scope", right: "Change Order" },
      ],
    },
  },
  {
    id: "d1n-terms-scope-ai",
    uids: ["d1_s03_q1_471432"],
    status: "draft",
    fields: {
      name: "Scope, AI and Licensing Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "Work added to a project without approval, so it grows beyond what was agreed", right: "Scope Creep" },
        { left: "Software that generates text or images from patterns learned from large amounts of data", right: "AI" },
        { left: "A license condition that says the original creator must be credited", right: "Attribution" },
        { left: "Using a work to earn money, for example in an ad or a product for sale", right: "Commercial Use" },
      ],
    },
  },
  {
    id: "d1n-terms-process",
    uids: ["d1_s03_q2_471429"],
    status: "draft",
    fields: {
      name: "Design Process Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "The ordered stages that take a project from first idea to finished file", right: "Design Process" },
        { left: "An early version of the design shown for comments before the final", right: "Draft" },
        { left: "The repeated cycle of showing work, getting comments and revising", right: "Feedback Loop" },
        { left: "One pass through the design cycle that produces a new version", right: "Iteration" },
      ],
    },
  },
  {
    id: "d1n-terms-documents",
    uids: ["d1_s03_q3_471431"],
    status: "draft",
    fields: {
      name: "Project Documents and Files",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "A document that sets the colors, fonts, logo use and sizes a brand's designs must follow", right: "Style Guide" },
        { left: "Several people editing or commenting on the same cloud file, at the same time or at different times", right: "Cloud Collaboration" },
        { left: "The agreed rules for naming, storing, versioning and backing up a project's files", right: "File Management" },
        { left: "What a project will deliver, how, and by when", right: "Project Scope" },
      ],
    },
  },
  {
    id: "d1n-terms-planning",
    uids: ["d1_s03_q4_471430"],
    status: "draft",
    fields: {
      name: "Planning Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "A document that sums up a project's background, goals, audience, message and deliverables", right: "Project Brief" },
        { left: "A schedule that splits a project into dated stages and milestones", right: "Project Timeline" },
        { left: "A quick drawing that explores an idea before work starts on the computer", right: "Sketch" },
        { left: "Technical requirements such as size, resolution, file format and where the design will be used", right: "Specifications" },
      ],
    },
  },
  {
    id: "d1n-terms-releases",
    uids: ["d1_s03_q5_471435"],
    status: "draft",
    fields: {
      name: "Ownership and Release Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "Art made of paths defined by math, so it stays sharp at any size", right: "Vector" },
        { left: "Work made under contract, where the contract states that the client owns it", right: "Work for Hire" },
        { left: "Signed permission from an owner to use a photo of a private building or place", right: "Location Release" },
        { left: "Signed permission from a person to use their recognizable face or body in a design", right: "Model Release" },
      ],
    },
  },
  {
    id: "d1n-terms-fair-use",
    uids: ["d1_s03_q6_471433"],
    status: "draft",
    fields: {
      name: "Copyright Exceptions",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "A new work that adapts or builds on an existing work", right: "Derivative Work" },
        { left: "The exception in the UK and many Commonwealth countries that is similar to fair use", right: "Fair Dealing" },
        { left: "A US legal exception that allows limited use of a protected work without permission, for purposes such as criticism, teaching or news", right: "Fair Use" },
        { left: "Creations of the mind, such as artwork, inventions, brand names and designs, that the law can protect", right: "Intellectual Property" },
      ],
    },
  },
  {
    id: "d1n-terms-usage",
    uids: ["d1_s03_q7_471434"],
    status: "draft",
    fields: {
      name: "Usage Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "Work whose copyright has expired or been given up, so anyone may use it", right: "Public Domain" },
        { left: "Fonts whose license does not allow them to be embedded in files you share", right: "Restricted Fonts" },
        { left: "A ready-made photo or graphic licensed from an agency, often for a fee", right: "Stock Image" },
        { left: "What a license lets you do with someone else's work: where, for how long and for what purpose", right: "Usage Rights" },
      ],
    },
  },
  {
    id: "d1n-terms-image-size",
    uids: ["d1_s04_q1_471436"],
    status: "draft",
    fields: {
      name: "Image Size Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "An image stored as a grid of pixels; another name for a raster image", right: "Bitmap" },
        { left: "How light or dark a color is", right: "Color Value" },
        { left: "How much detail an image holds, often given in pixels per inch (ppi)", right: "Image Resolution" },
        { left: "The width and height of an image, in pixels, inches or another unit", right: "Image Size" },
      ],
    },
  },
  {
    id: "d1n-terms-raster",
    uids: ["d1_s04_q3_471437"],
    status: "draft",
    fields: {
      name: "Raster and Vector Parts",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "A single item in a design, such as a shape, a block of text or a placed photo", right: "Object" },
        { left: "A line or curve made of anchor points that forms a vector shape", right: "Path" },
        { left: "The smallest square of color in a raster image", right: "Pixel" },
        { left: "An image made of pixels, such as a digital photo", right: "Raster" },
      ],
    },
  },
  {
    id: "d1n-terms-editing",
    uids: ["d1_s04_q4_471440"],
    status: "draft",
    fields: {
      name: "Editing and Color Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "The color mode built from red, green and blue light, used for screens", right: "RGB" },
        { left: "An edit that permanently changes a layer's pixels", right: "Destructive Editing" },
        { left: "An edit that can be changed or removed later without harming the original pixels", right: "Nondestructive Editing" },
        { left: "Lining up text or objects along a shared edge or center", right: "Alignment" },
      ],
    },
  },
  {
    id: "d1n-terms-color",
    uids: ["d1_s04_q5_471439"],
    status: "draft",
    fields: {
      name: "Color Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "The number of bits stored for each pixel, which sets how many colors it can show", right: "Bit Depth" },
        { left: "The color mode that mixes cyan, magenta, yellow and black inks for print", right: "CMYK" },
        { left: "The full range of colors a device or color mode can reproduce", right: "Gamut" },
        { left: "A graph that shows how many pixels sit at each brightness level, from shadows to highlights", right: "Histogram" },
      ],
    },
  },
  {
    id: "d1n-terms-pixels-process",
    uids: ["d1_s04_q6_471438"],
    status: "draft",
    fields: {
      name: "Pixel Process Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "Turning vector or type data into pixels", right: "Rasterizing" },
        { left: "Creating new pixel content from settings, as the Filter > Render commands (Clouds, Lighting Effects) do", right: "Rendering" },
        { left: "Changing an image's size by adding or removing pixels", right: "Resampling" },
        { left: "Changing an image's print size without adding or removing pixels", right: "Resizing" },
      ],
    },
  },
  {
    id: "d1n-terms-type-basics",
    uids: ["d1_s05_q1_471449"],
    status: "draft",
    fields: {
      name: "Type Basics",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "How big text is, usually measured in points", right: "Size" },
        { left: "The variant of a typeface, such as Regular, Bold or Italic", right: "Style" },
        { left: "The invisible line that letters sit on", right: "Text Baseline" },
      ],
    },
  },
  {
    id: "d1n-terms-elements",
    uids: ["d1_s05_q2_471446"],
    status: "draft",
    fields: {
      name: "Design Elements 1",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "A flat, two-dimensional area with a defined outline", right: "Shape" },
        { left: "The empty and filled areas around and between elements", right: "Space" },
        { left: "The look or feel of a surface, such as rough wood or smooth glass", right: "Texture" },
        { left: "The sense that all parts of a design belong together", right: "Unity" },
      ],
    },
  },
  {
    id: "d1n-terms-rhythm",
    uids: ["d1_s05_q3_471445"],
    status: "draft",
    fields: {
      name: "Design Principles 1",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "Using the same color, shape or element more than once to tie a design together", right: "Repetition" },
        { left: "Repeated elements with regular spacing that lead the eye through a design", right: "Rhythm" },
        { left: "Placing the subject on lines that divide the frame into thirds instead of in the center", right: "Rule of Thirds" },
        { left: "The size of an element compared with the other elements in a design", right: "Scale" },
      ],
    },
  },
  {
    id: "d1n-terms-focus",
    uids: ["d1_s05_q4_471442"],
    status: "draft",
    fields: {
      name: "Focus Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "The range of distance, from near to far, that looks sharp in a photo", right: "Depth of Field" },
        { left: "Making one element stand out more than the rest", right: "Emphasis" },
        { left: "How much of a scene the camera captures, set by the lens and the distance", right: "Field of View" },
        { left: "The spot where the viewer's eye lands first", right: "Focal Point" },
      ],
    },
  },
  {
    id: "d1n-terms-composition",
    uids: ["d1_s05_q5_471441"],
    status: "draft",
    fields: {
      name: "Composition Terms 1",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "The ratio of an image's width to its height, such as 16:9", right: "Aspect Ratio" },
        { left: "The part of a scene farthest from the viewer", right: "Background" },
        { left: "Spreading visual weight so no side of a design feels heavier, whether symmetric or not", right: "Balance" },
        { left: "A strong difference between elements, such as light and dark or large and small", right: "Contrast" },
      ],
    },
  },
  {
    id: "d1n-terms-space",
    uids: ["d1_s05_q6_471444"],
    status: "draft",
    fields: {
      name: "Design Principles 2",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "A mark that connects two points, used to guide the eye or separate content", right: "Line" },
        { left: "The sense of motion in a still image, created by direction, blur or repeated shapes", right: "Movement" },
        { left: "The empty area around and between the subjects of a design", right: "Negative Space" },
        { left: "Placing related items close together so they read as a group", right: "Proximity" },
      ],
    },
  },
  {
    id: "d1n-terms-tracking",
    uids: ["d1_s05_q7_471450"],
    status: "draft",
    fields: {
      name: "Type Spacing and Scale",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "Spacing applied evenly across a whole range of letters", right: "Tracking" },
        { left: "Stretching characters taller or shorter, as a percentage", right: "Vertical Scale" },
      ],
    },
  },
  {
    id: "d1n-terms-form",
    uids: ["d1_s05_q8_471443"],
    status: "draft",
    fields: {
      name: "Composition Terms 2",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "The part of a scene closest to the viewer", right: "Foreground" },
        { left: "A three-dimensional object with height, width and depth", right: "Form" },
        { left: "Using parts of the scene, such as a doorway or branches, to surround the subject", right: "Framing" },
        { left: "A pleasing combination of elements that look like they belong together", right: "Harmony" },
      ],
    },
  },
  {
    id: "d1n-terms-variety",
    uids: ["d1_s05_q9_471447"],
    status: "draft",
    fields: {
      name: "Variety, Camera and Type Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "Mixing different colors, shapes or sizes to keep a design interesting", right: "Variety" },
        { left: "A camera setting that makes white objects look white under different lighting", right: "White Balance" },
        { left: "Moving selected characters up or down from the baseline, measured in points", right: "Baseline Shift" },
        { left: "A complete set of letters, numbers and symbols in one design and style", right: "Font" },
      ],
    },
  },
  {
    id: "d1n-terms-leading",
    uids: ["d1_s05_q10_471448"],
    status: "draft",
    fields: {
      name: "Type Spacing Terms",
      promptHtml: "<p>Match each term to its definition.</p>",
      pairs: [
        { left: "Stretching characters wider or narrower, as a percentage", right: "Horizontal Scale" },
        { left: "The space between one specific pair of letters", right: "Kerning" },
        { left: "The distance from one line's baseline to the next line's baseline", right: "Leading" },
        { left: "How wide a line of text runs before it wraps", right: "Line Length" },
      ],
    },
  },

  // ---------- Fill in the blanks ----------
  {
    id: "d1n-fitb-destructive",
    uids: ["d1_s06_q1_471306"],
    status: "draft",
    fields: {
      name: "What Makes an Edit Destructive",
      sentence: "Whether an edit is destructive depends on the kind of edit and the kind of |1| it is applied to, such as a pixel layer or a Smart Object.",
      blanks: { 1: "layer" },
      helpIntro: "The same filter changes pixels for good on a pixel layer, but on a Smart Object it becomes an editable Smart Filter.",
    },
  },
  {
    id: "d1n-fitb-license",
    uids: ["d1_s06_q2_469225"],
    status: "draft",
    fields: {
      name: "License",
      sentence: "A |1| gives someone permission to use a work, such as a photo or logo, under stated terms.",
      blanks: { 1: "license" },
      helpIntro: "A license sets what you may do with a work: where, for how long, and whether you may change or sell it.",
    },
  },
  {
    id: "d1n-fitb-vertical-scale",
    uids: ["d1_s06_q3_469295"],
    status: "draft",
    fields: {
      name: "Vertical Scale",
      sentence: "Horizontal scaling changes the width of characters; vertical scaling changes their |1|.",
      blanks: { 1: "height" },
      helpIntro: "Both settings are in the Character panel and are given as a percentage of the normal shape.",
    },
  },
  {
    id: "d1n-fitb-style-guide",
    uids: ["d1_s06_q4_471302"],
    status: "draft",
    fields: {
      name: "Style Guide",
      sentence: "A brand's color, font and logo rules live in its style |1|, while the project brief covers goals, audience and deliverables.",
      blanks: { 1: "guide" },
      helpIntro: "The style guide controls how a design looks. The brief explains what the project is for.",
    },
  },
  {
    id: "d1n-fitb-usage-rights",
    uids: ["d1_s06_q5_471303"],
    status: "draft",
    fields: {
      name: "Usage Rights",
      sentence: "Usage |1| describe what a license lets you do with another person's work, such as where and for how long.",
      blanks: { 1: "rights" },
      helpIntro: "Check usage rights before any third-party image, font or AI asset goes into a client project.",
    },
  },
  {
    id: "d1n-fitb-model-release",
    uids: ["d1_s06_q6_469237"],
    status: "draft",
    fields: {
      name: "Model Release",
      sentence: "Before a photo of a recognizable person goes into an ad, get a signed |1| release.",
      blanks: { 1: "model" },
      helpIntro: "A model release covers people. A property (location) release covers private buildings and places.",
    },
  },
  {
    id: "d1n-fitb-points",
    uids: ["d1_s06_q7_471304"],
    status: "draft",
    fields: {
      name: "Measuring Type",
      sentence: "Font size in Photoshop is normally measured in |1|.",
      blanks: { 1: "points" },
      helpIntro: "One point is 1/72 of an inch. The unit can be changed in the Units & Rulers preferences.",
    },
  },
  {
    id: "d1n-fitb-serif",
    uids: ["d1_s06_q8_469407"],
    status: "draft",
    fields: {
      name: "Serif Typefaces",
      sentence: "|1| typefaces, such as Times New Roman, have small strokes at the ends of their letters.",
      blanks: { 1: "Serif" },
      helpIntro: "Typefaces without those strokes, such as Arial, are called sans serif.",
    },
  },
  {
    id: "d1n-fitb-gif",
    uids: ["d1_s06_q9_469322"],
    status: "draft",
    fields: {
      name: "GIF Format",
      sentence: "The |1| format supports simple animation but can store only 256 colors.",
      blanks: { 1: "GIF" },
      helpIntro: "The color limit makes GIF a poor choice for photos; use JPEG or PNG for those.",
    },
  },
  {
    id: "d1n-fitb-print",
    uids: ["d1_s06_q10_469302"],
    status: "draft",
    fields: {
      name: "Preparing Images for Each Use",
      sentence: "An image prepared for a website often needs different size and color settings than one prepared for |1|.",
      blanks: { 1: "print" },
      helpIntro: "Screens use RGB and pixel sizes. Print usually needs CMYK and a higher resolution, such as 300 ppi.",
    },
  },
  {
    id: "d1n-fitb-scope-creep",
    uids: ["d1_s06_q11_469346"],
    status: "draft",
    fields: {
      name: "Scope Creep",
      sentence: "Scope |1| happens when extra work slips into a project without approval.",
      blanks: { 1: "creep" },
      helpIntro: "A change order brings new work into the scope properly, with an updated timeline and fee.",
    },
  },
  {
    id: "d1n-fitb-purpose",
    uids: ["d1_s06_q12_469411"],
    status: "draft",
    fields: {
      name: "Starting a Project",
      sentence: "Before designing, define the project's |1|, its audience, and what that audience needs.",
      blanks: { 1: "purpose" },
      helpIntro: "Purpose answers why the design exists; every later choice should serve it.",
    },
  },
  {
    id: "d1n-fitb-render",
    uids: ["d1_s06_q13_469161"],
    status: "draft",
    fields: {
      name: "Render Filters",
      sentence: "Commands under Filter > |1| create new content, such as clouds or lighting effects.",
      blanks: { 1: "Render" },
      helpIntro: "Render filters generate pixels from settings instead of changing the detail that is already in the image.",
    },
  },
  {
    id: "d1n-fitb-preferences",
    uids: ["d1_s06_q14_469257"],
    status: "draft",
    fields: {
      name: "Photoshop Preferences",
      sentence: "On Windows, Photoshop's settings dialog is opened from Edit > |1|.",
      blanks: { 1: "Preferences" },
      helpIntro: "On macOS the same dialog is under Photoshop > Settings.",
    },
  },
  {
    id: "d1n-fitb-baseline-shift",
    uids: ["d1_s06_q15_471308"],
    status: "draft",
    fields: {
      name: "Baseline Shift",
      sentence: "Baseline shift is set in the |1| panel, or in the matching section of the Properties panel.",
      blanks: { 1: "Character" },
      helpIntro: "Baseline shift moves selected characters up or down, for example for a trademark symbol.",
    },
  },
  {
    id: "d1n-fitb-rgb-values",
    uids: ["d1_s06_q16_471307"],
    status: "draft",
    fields: {
      name: "RGB Values",
      sentence: "In RGB, 0, 0, 0 is black and 255, 255, 255 is white, so higher values give a |1| color.",
      blanks: { 1: "lighter" },
      helpIntro: "RGB mixes light: more light in each channel means a brighter result.",
    },
  },
  {
    id: "d1n-fitb-histogram",
    uids: ["d1_s06_q17_471305"],
    status: "draft",
    fields: {
      name: "Histogram",
      sentence: "A histogram shows how an image's |1| range is spread from shadows to highlights.",
      blanks: { 1: "tonal" },
      helpIntro: "A histogram bunched on one side suggests the image is too dark or too light.",
    },
  },
  {
    id: "d1n-fitb-form",
    uids: ["d1_s06_q18_469248"],
    status: "draft",
    fields: {
      name: "Form",
      sentence: "Unlike a flat shape, a form appears to have |1|.",
      blanks: { 1: "depth" },
      helpIntro: "Shading and perspective make a shape read as a three-dimensional form.",
    },
  },
  {
    id: "d1n-fitb-stock",
    uids: ["d1_s06_q19_469387"],
    status: "draft",
    fields: {
      name: "Stock Images",
      sentence: "Stock images are |1| photos and graphics that can be licensed instead of shooting new ones.",
      blanks: { 1: "existing" },
      helpIntro: "Stock saves the cost of a photo shoot, but each image still comes with license terms.",
    },
  },
  {
    id: "d1n-fitb-contrast",
    uids: ["d1_s06_q20_469170"],
    status: "draft",
    fields: {
      name: "Contrast",
      sentence: "|1| is the difference between elements, such as dark against light or large against small.",
      blanks: { 1: "Contrast" },
      helpIntro: "Contrast creates emphasis and makes text readable against its background.",
    },
  },

  // ---------- Post-assessment ----------
  {
    id: "d1n-restricted-fonts",
    uids: ["d1_s07_q1_471311"],
    status: "draft",
    fields: {
      name: "Restricted Fonts",
      promptHtml: "<p>A font's license marks it as restricted. What does that usually mean?</p>",
      options: [
        "It can be used only at sizes below 72 pt",
        "It can be used on your computer but cannot be embedded in files you send to others",
        "It cannot be combined with other fonts in one design",
        "It can be used only in print, never on screen",
      ],
      correctIndices: [1],
      helpIntro: "Font licenses control embedding. A restricted font can still be used for design work on the licensed computer, but it cannot travel inside a PDF or other shared file. Check the license before sending files.",
    },
  },
  {
    id: "d1n-client-topics",
    uids: ["d1_s07_q2_469218"],
    status: "draft",
    fields: {
      name: "Topics to Settle With the Client",
      promptHtml: "<p>Which three topics should a designer settle with the client before starting work? Choose three answers.</p>",
      options: ["What the project must achieve", "Which designer on the team does the work", "Who the audience is", "Which version of Photoshop to use", "What the audience needs from the design"],
      correctIndices: [0, 2, 4],
      helpIntro: "Goals, audience and audience needs decide whether the content is relevant. Internal choices such as staffing and software are the studio's business.",
    },
  },
  {
    id: "d1n-cc-by",
    uids: ["d1_s07_q3_469272"],
    status: "draft",
    fields: {
      name: "Creative Commons BY",
      promptHtml: "<p>A photo is shared under a Creative Commons <strong>BY</strong> license. What must you do to use it?</p>",
      options: ["Pay the creator a fee", "Use it only for non-commercial work", "Credit the original creator", "Share your result under the same license"],
      correctIndices: [2],
      helpIntro: "BY means attribution. NC adds non-commercial use only, ND forbids changes, and SA requires sharing the result under the same license.",
    },
  },
  {
    id: "d1n-brief-timeline-guide",
    uids: ["d1_s07_q4_471309"],
    status: "draft",
    fields: {
      name: "Project Documents",
      promptHtml: "<p>Match each document to what it does.</p>",
      pairs: [
        { left: "Sums up the project's goals, audience and deliverables", right: "Project brief" },
        { left: "Lays out the stages and due dates", right: "Project timeline" },
        { left: "Sets the brand rules for colors, fonts and logo use", right: "Style guide" },
      ],
      helpIntro: "A style guide keeps every design for a brand consistent.",
    },
  },
  {
    id: "d1n-file-formats",
    uids: ["d1_s07_q5_469397"],
    status: "draft",
    fields: {
      name: "File Formats",
      promptHtml: "<p>Match each file format to its description.</p>",
      pairs: [
        { left: "Lossless format with full transparency, common for web graphics", right: "PNG" },
        { left: "Supports simple animation but only 256 colors", right: "GIF" },
        { left: "Lossy format with small files, good for photos, no transparency", right: "JPEG" },
        { left: "Older uncompressed format with large files", right: "BMP" },
      ],
    },
  },
  {
    id: "d1n-image-requirements",
    uids: ["d1_s07_q6_469342"],
    status: "draft",
    fields: {
      name: "Image Requirements",
      promptHtml: "<p>Which statements about preparing images for different uses are true? Choose three answers.</p>",
      options: [
        "List every place the design will appear before you start",
        "An image set up for print can go into a video without changes",
        "A print version usually needs a higher resolution than a web version",
        "Resizing is the only change ever needed when moving an image between media",
        "If the audience mostly uses phones, check how the image looks on a small screen",
      ],
      correctIndices: [0, 2, 4],
      helpIntro: "Each medium has its own size, resolution and color needs, so plan the versions early.",
    },
  },
  {
    id: "d1n-iterations",
    uids: ["d1_s07_q7_469270"],
    status: "draft",
    fields: {
      name: "Iterations",
      promptHtml: "<p>Which three are iterations in a design process? Choose three answers.</p>",
      options: ["The signed contract", "A first sketch", "A draft shown to the client", "The final invoice", "A revised version made after client feedback"],
      correctIndices: [1, 2, 4],
      helpIntro: "An iteration is a version of the design produced by one pass through the cycle. Contracts and invoices are business documents, not versions of the design.",
    },
  },
  {
    id: "d1n-releases",
    uids: ["d1_s07_q8_469351"],
    status: "draft",
    fields: {
      name: "Releases",
      promptHtml: "<p>Which two releases might a photo shoot for an ad need? Choose two answers.</p>",
      options: ["Color release", "Model release", "Format release", "Property release", "Print release"],
      correctIndices: [1, 3],
      helpIntro: "A model release covers recognizable people. A property release covers private buildings, places or owned items.",
    },
  },
  {
    id: "d1n-background-contrast",
    uids: ["d1_s07_q9_469375"],
    status: "draft",
    fields: {
      name: "Background and Contrast",
      promptHtml: "<p>Match each composition term to its definition.</p>",
      pairs: [
        { left: "The part of the scene behind the subject, which often sets the mood", right: "Background" },
        { left: "A difference in light, color or size that makes elements stand out", right: "Contrast" },
      ],
    },
  },
  {
    id: "d1n-design-principles-a",
    uids: ["d1_s07_q10_469307"],
    status: "draft",
    fields: {
      name: "Design Principles",
      promptHtml: "<p>Match each design term to its definition.</p>",
      pairs: [
        { left: "The look or feel of a surface", right: "Texture" },
        { left: "Making one element stand out", right: "Emphasis" },
        { left: "Lining elements up along a shared edge or center", right: "Alignment" },
        { left: "Spreading visual weight evenly, symmetrically or asymmetrically", right: "Balance" },
      ],
    },
  },
  {
    id: "d1n-baseline",
    uids: ["d1_s07_q11_471319"],
    status: "draft",
    fields: {
      name: "Text Baseline",
      promptHtml: "<p>In typography, what is the baseline?</p>",
      options: ["The left edge of a text box", "The smallest font size allowed in a document", "The invisible line most letters sit on", "The default font of a document"],
      correctIndices: [2],
      helpIntro: "Letters such as g, p and y drop below the baseline. Baseline shift moves characters up or down from it.",
    },
  },
  {
    id: "d1n-text-scaling",
    uids: ["d1_s07_q12_469282"],
    status: "draft",
    fields: {
      name: "Text Scaling",
      promptHtml: "<p>Match each setting to what it changes.</p>",
      pairs: [
        { left: "Makes characters taller or shorter", right: "Vertical scaling" },
        { left: "Makes characters wider or narrower", right: "Horizontal scaling" },
        { left: "How wide a line of text runs before it wraps", right: "Line length" },
      ],
    },
  },
  {
    id: "d1n-type-menu",
    uids: ["d1_s07_q13_469334"],
    status: "draft",
    fields: {
      name: "Type Menu",
      promptHtml: "<p>Which Photoshop menu holds commands such as Rasterize Type Layer, Convert to Shape and Warp Text?</p>",
      options: ["Image", "Filter", "Select", "Type"],
      correctIndices: [3],
      helpIntro: "Commands that only apply to text layers are grouped in the Type menu.",
    },
  },
  {
    id: "d1n-type-concepts",
    uids: ["d1_s07_q14_469231"],
    status: "draft",
    fields: {
      name: "Typographic Concepts",
      promptHtml: "<p>Match each typographic term to its definition.</p>",
      pairs: [
        { left: "A complete set of letters and symbols in one design", right: "Font" },
        { left: "The regular, bold or italic version of a typeface", right: "Style" },
        { left: "How big text is, often measured in points", right: "Size" },
        { left: "Whether lines of text line up left, center, right or justified", right: "Alignment" },
      ],
    },
  },
  {
    id: "d1n-stock-images",
    uids: ["d1_s07_q16_469192"],
    status: "draft",
    fields: {
      name: "Stock Images",
      promptHtml: "<p>Which statements about stock images are true? Choose two answers.</p>",
      options: [
        "They are always free for any use",
        "Some are free, while others need a paid license",
        "They are all the same pixel size",
        "They are made by photographers or agencies for others to license",
        "They must be ordered for a single project",
      ],
      correctIndices: [1, 3],
      helpIntro: "Stock images save the time and cost of a custom shoot, but the license still sets how they may be used.",
    },
  },
  {
    id: "d1n-text-spacing",
    uids: ["d1_s07_q17_469445"],
    status: "draft",
    fields: {
      name: "Text Spacing",
      promptHtml: "<p>Match each spacing setting to its definition.</p>",
      pairs: [
        { left: "Space between one pair of letters", right: "Kerning" },
        { left: "Space applied evenly across a range of letters", right: "Tracking" },
        { left: "Vertical distance between lines of text", right: "Leading" },
      ],
    },
  },
  {
    id: "d1n-scope-creep",
    uids: ["d1_s07_q18_469421"],
    status: "draft",
    fields: {
      name: "Scope Creep",
      promptHtml: "<p>A client keeps adding \"small extras\" to a poster job without a new agreement. What is this called?</p>",
      options: ["Change order", "Iteration", "Scope creep", "Feedback loop"],
      correctIndices: [2],
      helpIntro: "Scope creep is work that grows without approval. The fix is a change order that updates the scope, timeline and fee.",
    },
  },
  {
    id: "d1n-hex",
    uids: ["d1_s07_q19_471318"],
    status: "draft",
    fields: {
      name: "Hexadecimal Colors",
      promptHtml: "<p>In the hex color <strong>#FF8800</strong>, match each pair of digits to the channel it sets.</p>",
      pairs: [
        { left: "FF (first pair)", right: "Red" },
        { left: "88 (second pair)", right: "Green" },
        { left: "00 (third pair)", right: "Blue" },
      ],
      helpIntro: "Each pair runs from 00 (none) to FF (full), so #FF8800 is full red, half green and no blue: orange.",
    },
  },
  {
    id: "d1n-camera-concepts",
    uids: ["d1_s07_q20_469206"],
    status: "draft",
    fields: {
      name: "Camera and Composition Concepts",
      promptHtml: "<p>Match each concept to its definition.</p>",
      pairs: [
        { left: "Using parts of the scene to surround the subject", right: "Framing" },
        { left: "The near-to-far range that looks sharp", right: "Depth of field" },
        { left: "How much of the scene the camera captures", right: "Field of view" },
        { left: "A camera setting that keeps whites neutral under different light", right: "White balance" },
      ],
    },
  },
  {
    id: "d1n-render-clouds",
    uids: ["d1_s07_q21_469373"],
    status: "draft",
    fields: {
      name: "Render Filters",
      promptHtml: "<p>What does <strong>Filter > Render > Clouds</strong> do to the selected layer?</p>",
      options: [
        "Removes the sky from a photo",
        "Fills it with a cloud pattern made from the foreground and background colors",
        "Converts it to a vector shape",
        "Blurs the area behind the subject",
      ],
      correctIndices: [1],
      helpIntro: "Render filters create new pixels from settings. Clouds replaces the layer's content, so run it on a new layer.",
    },
  },
  {
    id: "d1n-units",
    uids: ["d1_s07_q22_471312"],
    status: "draft",
    fields: {
      name: "Units of Measurement",
      promptHtml: "<p>Match each unit to its typical use.</p>",
      pairs: [
        { left: "Screen designs and image dimensions", right: "Pixels" },
        { left: "Type size", right: "Points" },
        { left: "Column widths in traditional page layout", right: "Picas" },
        { left: "Paper sizes for print", right: "Inches or centimeters" },
      ],
      helpIntro: "Whatever units a project uses, keep them consistent across its files.",
    },
  },
  {
    id: "d1n-design-concepts",
    uids: ["d1_s07_q23_469366"],
    status: "draft",
    fields: {
      name: "Design Concepts",
      promptHtml: "<p>Match each design term to its definition.</p>",
      pairs: [
        { left: "The sense of motion in a still image", right: "Movement" },
        { left: "Making an item bigger or smaller to show how important it is", right: "Sizing" },
        { left: "The empty area around and between subjects", right: "Negative Space" },
      ],
    },
  },
  {
    id: "d1n-design-elements",
    uids: ["d1_s07_q24_469432"],
    status: "draft",
    fields: {
      name: "Design Elements",
      promptHtml: "<p>Match each design element to its definition.</p>",
      pairs: [
        { left: "A mark connecting two points", right: "Line" },
        { left: "A three-dimensional object with depth", right: "Form" },
        { left: "A flat area with a defined outline", right: "Shape" },
        { left: "The areas around and between elements", right: "Space" },
      ],
    },
  },
  {
    id: "d1n-composition-terms",
    uids: ["d1_s07_q26_469158"],
    status: "draft",
    fields: {
      name: "Composition Terms",
      promptHtml: "<p>Match each composition term to its definition.</p>",
      pairs: [
        { left: "An image's width compared with its height", right: "Aspect ratio" },
        { left: "Placing the subject on lines that divide the frame into thirds", right: "Rule of thirds" },
        { left: "The part of the scene nearest the viewer", right: "Foreground" },
      ],
    },
  },
  {
    id: "d1n-ai-usage",
    uids: ["d1_s07_q27_471310"],
    status: "draft",
    fields: {
      name: "Usage Rights for AI Images",
      promptHtml: "<p>An image made with a generative AI tool can go into a client project without checking any usage terms.</p>",
      options: ["True", "False"],
      correctIndices: [1],
      helpIntro: "AI tools have their own terms of use, and the output can contain protected material. Check the tool's license and the client's rules, and note which assets were AI-generated.",
    },
  },
  {
    id: "d1n-design-principles-b",
    uids: ["d1_s07_q28_469221"],
    status: "draft",
    fields: {
      name: "Design Principles 3",
      promptHtml: "<p>Match each design principle to its definition.</p>",
      pairs: [
        { left: "Repeated elements that lead the eye through a design", right: "Rhythm" },
        { left: "The size of an element compared with the others", right: "Scale" },
        { left: "Grouping related items close together", right: "Proximity" },
        { left: "Using the same color, shape or element more than once", right: "Repetition" },
      ],
    },
  },
);
