// Triangle coefficient as a prime-exponent tuple, doubled arguments:
// Delta(a, b, c) = (a+b-c)! (a-b+c)! (-a+b+c)! / (a+b+c+1)!

// tuple += exponents of Delta(ta/2, tb/2, tc/2)
export const addTriangle = (table, tuple, ta, tb, tc) => {
  table.addFactorial(tuple, (ta + tb - tc) / 2, +1);
  table.addFactorial(tuple, (ta - tb + tc) / 2, +1);
  table.addFactorial(tuple, (-ta + tb + tc) / 2, +1);
  table.addFactorial(tuple, (ta + tb + tc) / 2 + 1, -1);
  return tuple;
};

export const triangleTuple = (table, ta, tb, tc, length) =>
  addTriangle(table, new Int32Array(length), ta, tb, tc);
