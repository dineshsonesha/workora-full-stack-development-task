// Two helpers for the page that do not touch the page itself, so "npm test" can check them without a
// browser (see test/helpers.test.mjs). app.js imports them. The .mjs ending tells Node.js that this
// file is a module, as the browser already knows from <script type="module">.

// TODO 4: debounce(fn, ms) returns a new function that waits for a pause.
//   Each call starts the wait again. fn runs once, with the arguments of the last call, when ms
//   milliseconds pass with no new call: typing "cloud" quickly then sends one request, not five.
//   Keep the timer in a variable outside the function you return. In that function, clearTimeout()
//   the old timer, then start a new one: setTimeout(() => fn(...args), ms).
export function debounce(fn, ms) {
  return fn;                         // no waiting yet: every key you press calls fn at once
}

// TODO 6: which page buttons to show. The page draws each number as a button and 'gap' as "...".
//   7 pages or fewer: every page.
//   More than 7: always 7 items, so the buttons do not move under the mouse:
//     pageNumbers(3, 21)  -> [1, 2, 3, 4, 5, 'gap', 21]         current page 4 or lower
//     pageNumbers(10, 21) -> [1, 'gap', 9, 10, 11, 'gap', 21]   in the middle
//     pageNumbers(19, 21) -> [1, 'gap', 17, 18, 19, 20, 21]     current page total - 3 or higher
//   No pages at all (total 0): [].
export function pageNumbers(current, total) {
  return Array.from({ length: total }, (_, i) => i + 1);
}
