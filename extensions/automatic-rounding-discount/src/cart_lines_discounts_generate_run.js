import {
  DiscountClass,
  OrderDiscountSelectionStrategy,
  ProductDiscountSelectionStrategy,
} from '../generated/api';

/**
  * @typedef {import("../generated/api").CartInput} RunInput
  * @typedef {import("../generated/api").CartLinesDiscountsGenerateRunResult} CartLinesDiscountsGenerateRunResult
  */

/**
  * @param {RunInput} input
  * @returns {CartLinesDiscountsGenerateRunResult}
  */
export function cartLinesDiscountsGenerateRun(input) {
  if (!input.cart.lines.length) {
    throw new Error('No cart lines found');
  }

  const hasOrderDiscountClass = input.discount.discountClasses.includes(
    DiscountClass.Order,
  );
  const hasProductDiscountClass = input.discount.discountClasses.includes(
    DiscountClass.Product,
  );

  if (!hasOrderDiscountClass && !hasProductDiscountClass) {
    return { operations: [] };
  }

  const operations = [];

  // if (hasOrderDiscountClass) {
  //   operations.push({
  //     orderDiscountsAdd: {
  //       candidates: [
  //         {
  //           message: '10% OFF ORDER',
  //           targets: [
  //             {
  //               orderSubtotal: {
  //                 excludedCartLineIds: [],
  //               },
  //             },
  //           ],
  //           value: {
  //             percentage: {
  //               value: 10,
  //             },
  //           },
  //         },
  //       ],
  //       selectionStrategy: OrderDiscountSelectionStrategy.First,
  //     },
  //   });
  // }

  if (hasProductDiscountClass) {
    // Create one candidate with all cart lines, each with its own discount value
    const candidates = input.cart.lines.map(line => {
      const price = parseFloat(line.cost.subtotalAmount.amount);
      const decimalPart = +(price % 1).toFixed(2); // e.g. 34.56 → 0.56

      if (decimalPart > 0) {
        return {
          message: `$${decimalPart} OFF`,
          targets: [
            {
              cartLine: {
                id: line.id,
              },
            },
          ],
          value: {
            fixedAmount: {
              amount: decimalPart,
            },
          },
        };
      }
      return null;
    }).filter(Boolean);

    if (candidates.length > 0) {
      operations.push({
        productDiscountsAdd: {
          candidates,
          // 👇 Important: use 'All' so Shopify applies discount to every line, not just first
          selectionStrategy: ProductDiscountSelectionStrategy.All,
        },
      });
    }
  }

  return {
    operations,
  };
}
