# Screen-reader checklist

Automated accessibility checks (axe, WCAG 2.2 A/AA rules, in `suites/generic/a11y/`) find only the problems a
machine can decide. Keyboard tests cover focus order and visible focus on login and checkout. This checklist
covers what neither can judge: whether the announced content makes sense. It supports US-34 and US-35.

Run it once per release and after every app upgrade, on the pages listed below.

## Setup

| Screen reader | Browser           | Platform | Start / stop                |
| ------------- | ----------------- | -------- | --------------------------- |
| NVDA (free)   | Firefox or Chrome | Windows  | Ctrl + Alt + N / Insert + Q |
| VoiceOver     | Safari            | macOS    | Cmd + F5                    |
| TalkBack      | Chrome            | Android  | both volume keys for 3 s    |

Use at least one desktop reader per release and TalkBack every second release. Start the app with
`npm run env:up`, dismiss the welcome banner and cookie notice once, and register a throwaway customer.

Useful NVDA keys: `H` next heading, `D` next landmark, `F` next form field, `B` next button, `Insert + F7` elements
list, `Insert + Space` toggles browse and focus mode.

## Pages

home (search results), product details dialog, login, registration, forgot password, basket, checkout (address,
delivery, payment, summary), order confirmation, order history, language menu.

## Checks

Mark each as pass, fail (file a bug) or n/a.

### Structure

- [ ] The page title announces where you are and changes on navigation (single-page app route changes).
- [ ] Exactly one `h1`; heading levels do not skip; headings describe their section.
- [ ] Landmarks exist and are labelled: banner, navigation, main, contentinfo.
- [ ] The elements list (links, buttons, form fields) reads sensibly out of context.

### Controls

- [ ] Every button and link announces a name that says what it does ("Add to basket: Apple Juice", not "button").
      Juice Shop's basket and address icon buttons fail this today ([JS-013](../bugs/JS-013-icon-buttons-without-names.md)).
- [ ] Toggle and state controls announce their state (expanded, selected, checked).
- [ ] The search field announces its label; submitting announces the result count or moves focus to the results.
- [ ] The product dialog takes focus when opened, traps it while open, and returns it to the trigger when closed.
- [ ] The language menu announces the current language and each option.

### Forms

- [ ] Every field announces its label, required state and format hint (password length, e-mail format).
- [ ] An invalid field announces its error when it appears, and the error names the field.
- [ ] Disabled fields announce why they are disabled, or the reason is announced nearby (forgot-password fields stay
      disabled until the security question loads).
- [ ] Select menus (security question, address, delivery method) announce the chosen option.

### Dynamic content

- [ ] "Added to basket" confirmations (snack bars) are announced without moving focus.
- [ ] The basket badge count change is announced or reachable.
- [ ] Loading states are announced, and the result when loading ends.
- [ ] Error toasts (failed request, offline) are announced (`role="alert"` or a polite live region).

### Tables and lists

- [ ] Basket, address and order-history tables announce column headers when moving between cells.
- [ ] Quantity controls in the basket announce the product they belong to.
- [ ] Prices are read as amounts with currency, in English and in German.

### Checkout journey end to end

- [ ] A screen-reader user can complete login → add to basket → checkout → confirmation without sighted help.
- [ ] The confirmation page announces the order id and total.

## Run log

| Date | App version | Reader / browser | Pages | Failed checks | Bug reports |
| ---- | ----------- | ---------------- | ----- | ------------- | ----------- |
| ‹›   | ‹›          | ‹›               | ‹›    | ‹›            | ‹›          |
