export class ValidationService {

  static getValidatorErrorMessage(validatorName: string, validatorValue?: any) {
    const config = {
      'invalidEmailAddress': 'Invalid email address',
      'invalidPassword': 'Invalid password. Password must be at least 6 characters long, and contain a number.',
      'minlength': `Minimum length ${validatorValue.requiredLength}`,
      'maxlength': `Maximum length ${validatorValue.requiredLength}`,
      'invalidBirthday': 'You must be at least 18 years old to join',
      'required': 'This field is required',
      'invalidBirthdayFormat': 'Date must be in yyyy-mm-dd format'
    };

    return config[validatorName];
  }

  static emailValidator(control) {
    // RFC 2822 compliant regex
    if (control.value.match(/[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?/)) {
      return null;
    } else {
      return { 'invalidEmailAddress': true };
    }
  }

  static checkboxValidator(control) {
    return control.value ? null : { 'required': true };
  }

  static adultBirthdayValidator(control) {
    if (!control.value) {
      return null; // 'required' handles the empty case
    }
    const parts = String(control.value).split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) {
      return { 'invalidBirthdayFormat': true };
    }
    const birth = new Date(parts[0], parts[1] - 1, parts[2]);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age >= 18 ? null : { 'invalidBirthday': true };
  }

  static birthdayValidator(control) {
    const input = control.value.date;

    const date = new Date(input);
    if (!date) {
      return { 'invalidBirthdayFormat': true };
    }

    return null;
  }

  private isDate(date: Date): boolean {
    return (date !== <any>'Invalid Date') && !isNaN(<any>date);
  }

}
