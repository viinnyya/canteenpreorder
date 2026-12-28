# Mutation check

Three functions were broken on purpose, one at a time. Each time the test suite was run and the named test failed. Every mutation was reverted afterwards and none was committed. The run on the unchanged code is green (see test-run.txt).

### Mutation 1: password maximum changed from 72 to 80 (controllers/authController.js). Caught by U-02
```diff
-  } else if (password.length > 72) {
+  } else if (password.length > 80) {
```

```
✖ U-02 password: 8 and 72 characters are accepted, 7 and 73 are refused (0.656321ms)
ℹ tests 26
ℹ pass 25
ℹ fail 1
✖ U-02 password: 8 and 72 characters are accepted, 7 and 73 are refused (0.656321ms)
```

### Mutation 2: quantity maximum changed from 20 to 99 (controllers/orderController.js). Caught by R-10
```diff
-      if (!Number.isInteger(qty) || qty < 0 || qty > MAX_QUANTITY) {
+      if (!Number.isInteger(qty) || qty < 0 || qty > 99) {
```

```
✖ R-10 an order with quantity 21 is refused with 400 and nothing is saved (26.028263ms)
ℹ tests 26
ℹ pass 25
ℹ fail 1
✖ R-10 an order with quantity 21 is refused with 400 and nothing is saved (26.028263ms)
```

### Mutation 3: owner check removed from showMine, so any student can read any order (controllers/orderController.js). Caught by R-06
```diff
-  if (!order || order.student_id !== req.session.user.id) return notFound(res);
+  if (!order) return notFound(res);
```

```
✖ R-06 student A cannot read student B's order: 404, same as a missing order (26.193257ms)
ℹ tests 26
ℹ pass 25
ℹ fail 1
✖ R-06 student A cannot read student B's order: 404, same as a missing order (26.193257ms)
```
