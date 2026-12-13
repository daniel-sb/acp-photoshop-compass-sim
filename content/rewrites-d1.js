// Rewritten items for Domain 1, in our own words. Loaded before app.js.
// status: "draft" (waiting for review), "revise" (reviewer asked for changes), "approved" (replaces the original).
// Only "approved" entries change what students see. One entry can cover several uids when the
// source bank repeats the same item in more than one section.
// Steps keep the bank's "Select ..." wording so the right option does not stand out among distractors.
(window.ACP_REWRITES ||= []).push(
  {
    id: "d1-rasterize-logo",
    uids: ["d1_s04_q2_469174", "d1_s07_q25_469415"],
    status: "draft",
    fields: {
      name: "Rasterize a Vector Logo",
      promptHtml: "<p>The <strong>Logo_vector</strong> layer is a vector smart object. Convert it to pixels, then clear the white area around the logo with the Magic Wand tool and the Delete key so the logo can sit on a coloured poster.</p>",
      helpIntro: "Vector layers must be rasterized before pixel tools such as the Magic Wand and Delete can change them. Rasterizing is also needed for some filters and for file formats that cannot store vector data.",
      helpSteps: [
        "Select and hold (or right-click) the Logo_vector layer",
        "Select Rasterize Layer",
        "Select the Magic Wand Tool",
        "Select the white area around the logo",
        "Select the Delete key on the keyboard",
      ],
    },
  },
  {
    id: "d1-destructive-vs-nondestructive",
    uids: ["d1_s04_q7_471316", "d1_s07_q15_471315"],
    status: "draft",
    fields: {
      name: "Destructive or Nondestructive?",
      promptHtml: "<p>Drag each editing type onto the description that fits it.</p>",
      helpIntro: "Adjustments applied straight to a layer (Image > Adjustments) change its pixels, so they are destructive. Adjustment layers, layer masks and Smart Filters keep the original pixels, so they are nondestructive, at the cost of a larger file.",
      helpSteps: [
        "Drag Destructive to Changes the layer's pixels directly",
        "Drag Destructive to Hard to reverse once the file is saved and closed",
        "Drag Nondestructive to Keeps the original pixels so settings can be changed later",
        "Drag Nondestructive to Usually makes the file larger",
      ],
    },
  },
  {
    id: "d1-cmyk-for-print",
    uids: ["d1_s04_q8_469392"],
    status: "draft",
    fields: {
      name: "Prepare a Photo for Print (CMYK)",
      promptHtml: "<p>This brochure photo is going to an offset printer. Change the document to <strong>CMYK Color</strong> mode and keep its layers and smart objects as they are.</p>",
      helpIntro: "Offset printing uses cyan, magenta, yellow and black inks, so print files are usually converted to CMYK. Some bright RGB colours cannot be printed and will look slightly duller after the conversion.",
      helpSteps: [
        "Select the Image menu",
        "Select Mode",
        "Select CMYK Color",
        "Select Don't Flatten",
        "Select Don't Rasterize",
        "Select OK or select the Enter key on the keyboard",
      ],
    },
  },
);
