# BUG-08: Screen readers don't connect errors and hints to their field

- **Severity:** Medium (accessibility, WCAG 1.3.1 and 3.3.1)
- **Where:** Every form, all browsers
- **Found by:** TC-48. An axe scan does not notice this one

## Steps

1. Open **Create an account** with a screen reader.
2. Move to the password field.

**Expected:** "Password, at least 8 characters".

**Actual:** only "Password". Error messages below a field weren't read either.

## Fix

`client/src/components/TextField.jsx` and `SelectField.jsx`: the message is linked to its field with `aria-describedby`.
