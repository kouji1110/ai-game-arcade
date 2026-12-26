/** Which pictures of the site are sent small, and in which widths (in pixels). First match wins. Used by scripts/pics.mjs. */
export const PIC_KINDS = [
  [/^play\/[a-z0-9-]+\/poster\.jpg$/, [160, 240, 480, 800]],
  [/^play\/[a-z0-9-]+\/thumbnail\.(jpg|png|webp)$/, [240, 480, 800, 1280]],
  [/^lives\/[a-z0-9-]+\.jpg$/, [240, 360, 800]],
  [/^covers\/[a-z0-9-]+\.jpg$/, [160, 240, 480]],
  [/^covers\/mysteries\/[a-z0-9-]+\.jpg$/, [240, 360, 800]],
  [/^stories\/hon\/[a-z-]+\.jpg$/, [160, 240, 480, 1200]],
  [/^stories\/[a-z0-9-]+\/\d\d\.jpg$/, [800, 1200]],
  [/^art\/[a-z0-9-]+\/thumbnail\.(jpg|png)$/, [240, 480, 800]],
  [/^art\/[a-z0-9-]+\/near\.jpg$/, [800, 1080]],
  [/^art\/[a-z0-9-]+\/near-\d\.jpg$/, [400, 800]],
  [/^art\/[a-z0-9-]+\/prints\/\d{4}\.jpg$/, [800, 1200, 1600]],
  // Not `…-pan.jpg`: a canvas turns that one as it is.
  [/^damashie\/(?![a-z0-9-]*-pan\.)[a-z0-9-]+\.jpg$/, [240, 480, 960]],
  [/^zukan\/(?:[a-z]+\/)?[a-z0-9-]+\.(jpg|webp)$/, [240, 480, 960]],
  [/^radio\/shows\/[a-z]+\.jpg$/, [480, 800]],
  [/^tools\/stamp\/[a-z]+\.png$/, [240, 480]],
  [/^kanban\/photo\/[a-z]+-near\.jpg$/, [1200]],
  [/^kanban\/photo\/[a-z]+\.jpg$/, [480, 800, 1200]],
  [/^kanban\/title-phone-(?:day|lit|night)\.jpg$/, [800]],
  [/^kanban\/(?:title|karaoke|anshin|doubutsu|kuma|tokei|yakata|sora)-(?:day|lit|night)\.jpg$/, [800, 1200]],
  [/^kanban\/[a-z]+-(?:day|lit|night)\.jpg$/, [400, 600]],
  [/^tools\/(?:thumbs\/)?[a-z0-9-]+\.jpg$/, [240, 480, 800]],
  [/^nanpun\/[a-z0-9-]+\.jpg$/, [240, 480, 800]],
  [/^kodomo\/[a-z0-9-]+\.jpg$/, [240, 480]],
  [/^log-img\/map-[ab]\.webp$/, [480, 800]],
  [/^films\/scenes\/[a-z0-9-]+\/[a-z0-9-]+\.jpg$/, [320, 640]],
  [/^films\/tall-[a-z0-9-]+\.jpg$/, [800]],
  [/^films\/kao-[a-z0-9-]+\.jpg$/, [360, 800, 1200]],
  [/^films\/[a-z0-9-]+\.jpg$/, [360, 720]],
];
export const widthsOf = (path) => PIC_KINDS.find(([re]) => re.test(path))?.[1];
export const picFile = (path, width) => `_img/${width}/${path}.avif`;
