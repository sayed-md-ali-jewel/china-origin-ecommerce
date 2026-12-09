export interface IManualPaymentAccounts {
  bkashNumber: string;
  bkashAccountType: string;
  nagadNumber: string;
  nagadAccountType: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankBranch: string;
  bankRoutingNumber: string;
}

export const DEFAULT_MANUAL_PAYMENT_ACCOUNTS: IManualPaymentAccounts = {
  bkashNumber: "01700-000000",
  bkashAccountType: "Merchant",
  nagadNumber: "01700-000000",
  nagadAccountType: "Merchant",
  bankName: "Eastern Bank PLC",
  bankAccountName: "China Origin Ltd.",
  bankAccountNumber: "112-0049-8832-01",
  bankBranch: "Gulshan Branch",
  bankRoutingNumber: "",
};

export function normalizeManualPaymentAccounts(
  raw?: Partial<IManualPaymentAccounts> | null
): IManualPaymentAccounts {
  const str = (v: unknown, fallback: string) =>
    typeof v === "string" && v.trim() ? v.trim() : fallback;

  return {
    bkashNumber: str(raw?.bkashNumber, DEFAULT_MANUAL_PAYMENT_ACCOUNTS.bkashNumber),
    bkashAccountType: str(
      raw?.bkashAccountType,
      DEFAULT_MANUAL_PAYMENT_ACCOUNTS.bkashAccountType
    ),
    nagadNumber: str(raw?.nagadNumber, DEFAULT_MANUAL_PAYMENT_ACCOUNTS.nagadNumber),
    nagadAccountType: str(
      raw?.nagadAccountType,
      DEFAULT_MANUAL_PAYMENT_ACCOUNTS.nagadAccountType
    ),
    bankName: str(raw?.bankName, DEFAULT_MANUAL_PAYMENT_ACCOUNTS.bankName),
    bankAccountName: str(
      raw?.bankAccountName,
      DEFAULT_MANUAL_PAYMENT_ACCOUNTS.bankAccountName
    ),
    bankAccountNumber: str(
      raw?.bankAccountNumber,
      DEFAULT_MANUAL_PAYMENT_ACCOUNTS.bankAccountNumber
    ),
    bankBranch: str(raw?.bankBranch, DEFAULT_MANUAL_PAYMENT_ACCOUNTS.bankBranch),
    bankRoutingNumber:
      typeof raw?.bankRoutingNumber === "string"
        ? raw.bankRoutingNumber.trim()
        : DEFAULT_MANUAL_PAYMENT_ACCOUNTS.bankRoutingNumber,
  };
}
