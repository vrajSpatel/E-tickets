// The login and sign-up pages
export class AuthPage {
  constructor(page) {
    this.page = page;
    this.name = page.getByLabel('Name');
    this.email = page.getByLabel('Email');
    this.password = page.getByLabel('Password');
    this.error = page.getByRole('alert');
    this.logInButton = page.getByRole('button', { name: 'Log in' });
    this.signUpButton = page.getByRole('button', { name: 'Create account' });
    this.logOutButton = page.getByRole('button', { name: 'Log out' });
  }

  async logIn({ email, password }) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.logInButton.click();
  }

  async signUp({ name, email, password }) {
    await this.page.goto('/register');
    await this.name.fill(name);
    await this.email.fill(email);
    await this.password.fill(password);
    await this.signUpButton.click();
  }
}
