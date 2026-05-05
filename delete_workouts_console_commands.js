(async () => {
  const DRY_RUN = true;        // change to false to actually delete
  const MAX_DELETE = 500;      // safety cap; increase if needed
  const DELAY_MS = 900;
  const EMPTY_CHECKS = 5;      // how many times to wait/check before deciding page is empty

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const isVisible = (el) => {
    if (!el) return false;
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      rect.width > 0 &&
      rect.height > 0
    );
  };

  const getRows = () =>
    [...document.querySelectorAll("tbody tr.SortableTableLayout_tableRow__iHLrR")]
      .filter(isVisible);

  const getFirstRow = () => getRows()[0] || null;

  const getWorkoutName = (row) =>
    row?.querySelector('td[data-title="Name"]')?.textContent.trim() || "(unknown workout)";

  const getEllipsisButton = (row) =>
    row?.querySelector(".WorkoutsList_ellipsisMenu__4RZ\\+p button") || null;

  const getActionMenuDelete = () =>
    [...document.querySelectorAll(".ActionMenuItem_actionMenuItem__kUf7T, button")]
      .filter(isVisible)
      .find(el => el.textContent.trim() === "Delete");

  const getConfirmDelete = () =>
    [...document.querySelectorAll(".Button_danger__hwLq8")]
      .filter(isVisible)
      .find(el => el.textContent.trim() === "Delete");

  const waitForFirstRow = async () => {
    for (let i = 0; i < EMPTY_CHECKS; i++) {
      const row = getFirstRow();
      if (row) return row;
      await sleep(DELAY_MS);
    }
    return null;
  };

  let firstRow = await waitForFirstRow();
  const initialRows = getRows();

  console.log(`Currently visible rows: ${initialRows.length}`);
  console.log("First visible workout:", firstRow ? getWorkoutName(firstRow) : "none");

  if (DRY_RUN) {
    console.log("DRY RUN ONLY. No workouts deleted.");
    console.log("Set DRY_RUN = false and run again.");
    return;
  }

  if (!confirm(`Start deleting workouts from the top until no more appear, up to MAX_DELETE=${MAX_DELETE}? This cannot be undone.`)) {
    console.log("Cancelled.");
    return;
  }

  let deleted = 0;
  let consecutiveFailures = 0;

  while (deleted < MAX_DELETE) {
    const row = await waitForFirstRow();

    if (!row) {
      console.log("No visible workout rows remain. Stopping.");
      break;
    }

    const name = getWorkoutName(row);
    const ellipsis = getEllipsisButton(row);

    if (!ellipsis) {
      console.warn("Could not find ellipsis button for first row:", name);
      consecutiveFailures++;
      if (consecutiveFailures >= 3) break;
      await sleep(DELAY_MS);
      continue;
    }

    console.log(`Deleting ${deleted + 1}: ${name}`);

    ellipsis.click();
    await sleep(DELAY_MS);

    const actionDelete = getActionMenuDelete();
    if (!actionDelete) {
      console.warn("Could not find ActionMenu Delete button. Retrying...");
      consecutiveFailures++;
      if (consecutiveFailures >= 3) break;
      document.body.click();
      await sleep(DELAY_MS);
      continue;
    }

    actionDelete.click();
    await sleep(DELAY_MS);

    const confirmDelete = getConfirmDelete();
    if (!confirmDelete) {
      console.warn("Could not find final red Delete confirmation button. Retrying...");
      consecutiveFailures++;
      if (consecutiveFailures >= 3) break;
      document.body.click();
      await sleep(DELAY_MS);
      continue;
    }

    confirmDelete.click();

    deleted++;
    consecutiveFailures = 0;

    await sleep(DELAY_MS * 2);
  }

  console.log(`Finished. Deleted ${deleted} workout(s).`);

  if (deleted >= MAX_DELETE) {
    console.log("Stopped because MAX_DELETE was reached. Increase MAX_DELETE and run again if needed.");
  }
})();
