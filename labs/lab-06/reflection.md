# Lab 6 Reflection

## 1. What did normalization change in your design, and what problem would it have caused later?
One change it made was that it blocked duplicates for users so s atudent could have two profiles. that would ahve caused a problem where the system and student wouldn't know what courses were still needed.

## 2. What could user B see with RLS off? Why does hiding a button in the interface not protect data?
When I was doing this as user B with RLS off i was still unable to see user A's data. But in theory with RLS off the database is no longer blocking aything.

## 3. Which file holds your secret keys, and how do you know it is not on GitHub?
I stored my keys in .env.local but never used secret keys specifically. When looking at Github there was no folder for .env.local so I know it is not in Github.