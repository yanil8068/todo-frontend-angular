import { AbstractControl, ValidationErrors } from '@angular/forms';

export function nonBlankValidator(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '');
  return value.trim().length > 0 ? null : { blank: true };
}
