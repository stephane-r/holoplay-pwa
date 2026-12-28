// A Blob URL rather than a `data:` URI: large libraries exceeded browsers'
// URL length limits and produced truncated or failed downloads.
export const generateAndDownloadFile = (data: unknown, filename: string) => {
  const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const $link = document.createElement("a");

  $link.href = url;
  $link.download = filename;
  $link.style.display = "none";
  document.body.appendChild($link);
  $link.click();
  document.body.removeChild($link);
  // Revoked on the next tick: some browsers start the download
  // asynchronously after click().
  setTimeout(() => URL.revokeObjectURL(url), 0);
};
