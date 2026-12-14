/**
 * Media Utility to handle various image and video sources.
 */

/**
 * Converts a standard Google Drive sharing link to a direct download link
 * that can be used in <img> and <video> tags.
 */
export function getDriveDirectLink(url: string): string {
  if (!url || typeof url !== 'string') return url;
  
  // Example: https://drive.google.com/file/d/1A2B3C4D5E6F/view?usp=sharing
  const driveRegex = /\/file\/d\/([a-zA-Z0-9_-]+)\//;
  const match = url.match(driveRegex);
  
  if (match && match[1]) {
    return `https://drive.google.com/uc?export=view&id=${match[1]}`;
  }
  
  return url;
}

/**
 * Checks if a URL is likely a video based on extension or platform.
 */
export function isVideo(url: string): boolean {
  if (!url) return false;
  const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov'];
  const isDirectVideo = videoExtensions.some(ext => url.toLowerCase().includes(ext));
  const isEmbed = url.includes('youtube.com') || url.includes('youtu.be') || url.includes('vimeo.com') || url.includes('mux.com');
  
  return isDirectVideo || isEmbed;
}

/**
 * Processes any media URL to be compatible with the UI.
 */
export function resolveMediaUrl(url: string): string {
  if (url.includes('drive.google.com')) {
    return getDriveDirectLink(url);
  }
  return url;
}
