/** Whether this is a phone, or as small as one. Picture and shadows are a little coarser then. */
export function isSmallScreen(): boolean {
  return document.documentElement.clientWidth < 800;
}
