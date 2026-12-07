"use client";

import { useState } from "react";
import { IProduct, IProductColor } from "@/types";
import { STANDARD_SIZES } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import { calculateProductPrice } from "@/lib/pricing";
import { Trash2, Plus, Calculator, AlertCircle } from "lucide-react";

function getColorName(col: string | IProductColor): string {
  return typeof col === "string" ? col : col.name;
}

export interface MatrixRow {
  id: string;
  productId: string;
  product?: IProduct;
  color: string;
  quantities: Record<string, number>; // size -> quantity
}

interface BulkMatrixTableProps {
  products: IProduct[];
  matrixRows: MatrixRow[];
  onChange: (rows: MatrixRow[]) => void;
}

export default function BulkMatrixTable({
  products,
  matrixRows,
  onChange,
}: BulkMatrixTableProps) {
  const addRow = () => {
    if (products.length === 0) return;
    const defaultProduct = products[0];
    const firstCol = defaultProduct.colors?.[0];
    const defaultColor = firstCol ? getColorName(firstCol) : "Black";
    const newRow: MatrixRow = {
      id: `row-${Date.now()}-${Math.random()}`,
      productId: defaultProduct._id,
      product: defaultProduct,
      color: defaultColor,
      quantities: {
        XS: 0,
        S: 10,
        M: 20,
        L: 20,
        XL: 10,
        "2XL": 0,
      },
    };
    onChange([...matrixRows, newRow]);
  };

  const removeRow = (id: string) => {
    onChange(matrixRows.filter((r) => r.id !== id));
  };

  const updateProduct = (rowId: string, productId: string) => {
    const prod = products.find((p) => p._id === productId);
    onChange(
      matrixRows.map((row) => {
        if (row.id === rowId) {
          const firstCol = prod?.colors?.[0];
          const colorName = firstCol ? getColorName(firstCol) : row.color;
          return {
            ...row,
            productId,
            product: prod,
            color: colorName,
          };
        }
        return row;
      })
    );
  };

  const updateColor = (rowId: string, color: string) => {
    onChange(
      matrixRows.map((row) => (row.id === rowId ? { ...row, color } : row))
    );
  };

  const updateQuantity = (rowId: string, size: string, qty: number) => {
    onChange(
      matrixRows.map((row) => {
        if (row.id === rowId) {
          return {
            ...row,
            quantities: {
              ...row.quantities,
              [size]: Math.max(0, qty),
            },
          };
        }
        return row;
      })
    );
  };

  // Grand totals
  let grandTotalUnits = 0;
  let grandEstimatedPrice = 0;

  matrixRows.forEach((row) => {
    const totalRowUnits = Object.values(row.quantities).reduce((acc, q) => acc + (q || 0), 0);
    grandTotalUnits += totalRowUnits;
    if (row.product) {
      const calc = calculateProductPrice(row.product, totalRowUnits);
      grandEstimatedPrice += calc.totalPrice;
    }
  });

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-sm">
      <div className="p-4 sm:p-5 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-800/30">
        <div>
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-amber-600" />
            Product & Size-Color Quantity Matrix
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Input production piece counts by size and variant. Volume tier rates recalculate dynamically.
          </p>
        </div>
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-xs font-semibold uppercase tracking-wider rounded-lg transition"
        >
          <Plus className="w-4 h-4" /> Add Item Row
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold uppercase tracking-wider border-b border-zinc-200 dark:border-zinc-700">
              <th className="p-3 min-w-[220px]">Product Model</th>
              <th className="p-3 min-w-[130px]">Color Variant</th>
              {STANDARD_SIZES.slice(0, 6).map((sz) => (
                <th key={sz} className="p-3 text-center min-w-[65px]">
                  {sz}
                </th>
              ))}
              <th className="p-3 text-center min-w-[80px]">Total Pcs</th>
              <th className="p-3 text-right min-w-[100px]">Est. Rate</th>
              <th className="p-3 text-right min-w-[110px]">Row Subtotal</th>
              <th className="p-3 text-center w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {matrixRows.length === 0 ? (
              <tr>
                <td colSpan={12} className="p-8 text-center text-zinc-400">
                  No products added yet. Click &ldquo;Add Item Row&rdquo; above or upload a spreadsheet.
                </td>
              </tr>
            ) : (
              matrixRows.map((row) => {
                const totalUnits = Object.values(row.quantities).reduce(
                  (a, b) => a + (b || 0),
                  0
                );
                const pricing = row.product
                  ? calculateProductPrice(row.product, totalUnits)
                  : { unitPrice: 0, totalPrice: 0, isBulkRate: false, meetsMoq: true, moq: 1 };

                return (
                  <tr
                    key={row.id}
                    className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition"
                  >
                    {/* Product Selector */}
                    <td className="p-3">
                      <select
                        value={row.productId}
                        onChange={(e) => updateProduct(row.id, e.target.value)}
                        className="w-full p-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded text-xs font-medium focus:ring-1 focus:ring-amber-500"
                      >
                        {products.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.title} (MOQ: {p.moq || 1})
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Color Selector */}
                    <td className="p-3">
                      <select
                        value={row.color}
                        onChange={(e) => updateColor(row.id, e.target.value)}
                        className="w-full p-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded text-xs focus:ring-1 focus:ring-amber-500"
                      >
                        {(row.product?.colors?.length ? row.product.colors : ["Standard"]).map(
                          (col) => {
                            const name = getColorName(col);
                            return (
                              <option key={name} value={name}>
                                {name}
                              </option>
                            );
                          }
                        )}
                      </select>
                    </td>

                    {/* Size input cells */}
                    {STANDARD_SIZES.slice(0, 6).map((sz) => (
                      <td key={sz} className="p-2 text-center">
                        <input
                          type="number"
                          min={0}
                          value={row.quantities[sz] ?? 0}
                          onChange={(e) =>
                            updateQuantity(row.id, sz, parseInt(e.target.value) || 0)
                          }
                          className="w-14 text-center p-1.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded text-xs font-semibold focus:ring-1 focus:ring-amber-500"
                        />
                      </td>
                    ))}

                    {/* Row Total Units */}
                    <td className="p-3 text-center font-bold text-zinc-900 dark:text-zinc-100">
                      {totalUnits}
                      {row.product && totalUnits < row.product.moq && (
                        <span
                          title={`Below MOQ (${row.product.moq})`}
                          className="inline-block ml-1 text-red-500"
                        >
                          <AlertCircle className="w-3.5 h-3.5 inline" />
                        </span>
                      )}
                    </td>

                    {/* Estimated Unit Price */}
                    <td className="p-3 text-right">
                      <span className="font-semibold text-amber-700 dark:text-amber-400">
                        {formatCurrency(pricing.unitPrice)}
                      </span>
                      {pricing.isBulkRate && (
                        <span className="block text-[10px] text-zinc-400">Volume Tier</span>
                      )}
                    </td>

                    {/* Row Total Price */}
                    <td className="p-3 text-right font-extrabold text-zinc-900 dark:text-zinc-100">
                      {formatCurrency(pricing.totalPrice)}
                    </td>

                    {/* Delete Row */}
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        className="text-zinc-400 hover:text-red-500 transition p-1"
                        title="Delete row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Matrix Summary Bar */}
      {matrixRows.length > 0 && (
        <div className="p-4 bg-zinc-900 text-white flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-6">
            <div>
              <span className="text-zinc-400 text-xs block uppercase tracking-wider">
                Total Matrix Volume
              </span>
              <span className="text-lg font-bold">{grandTotalUnits.toLocaleString()} units</span>
            </div>
            <div>
              <span className="text-zinc-400 text-xs block uppercase tracking-wider">
                Product Lines
              </span>
              <span className="text-lg font-bold">{matrixRows.length} lines</span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-zinc-400 text-xs block uppercase tracking-wider">
              Aggregate Estimated Bulk Total
            </span>
            <span className="text-2xl font-extrabold text-amber-400">
              {formatCurrency(grandEstimatedPrice)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

