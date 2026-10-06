import { Pipe, PipeTransform } from '@angular/core';

/**
 * Pure helper function to format monetary amounts in Tunisian Dinars.
 * Compliant with fr-TN locale conventions: 3 decimal places followed by 'DT'.
 */
export function formatMoney(
    value: number | string | null | undefined,
    showSuffix: boolean = true
): string {
    if (value === null || value === undefined || value === '') {
        return showSuffix ? '0,000 DT' : '0,000';
    }

    const numeric = typeof value === 'string' ? Number(value) : value;

    if (isNaN(numeric)) {
        return showSuffix ? '0,000 DT' : '0,000';
    }

    const formatter = new Intl.NumberFormat('fr-TN', {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3
    });

    const formatted = formatter.format(numeric);
    return showSuffix ? `${formatted} DT` : formatted;
}

/**
 * Formats a monetary number or numeric string into Tunisian Dinars (e.g., 12.500 DT).
 * Strictly presentational; performs no business calculations or currency conversions.
 */
@Pipe({
    name: 'moneyFormat',
    standalone: true
})
export class MoneyFormatPipe implements PipeTransform {
    transform(value: number | string | null | undefined, showSuffix: boolean = true): string {
        return formatMoney(value, showSuffix);
    }
}
