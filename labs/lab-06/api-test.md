# API test

API used: Nager.Date public holidays (https://date.nager.at)
My route: /api/holidays

## Test 1: Working
- Status code: 200
- What the app showed: a list of holidays in the term: MLK Day, Lincoln's Birthday, Presidents Day, and Good Friday.

## Test 2: API down
- How I forced it: changed the API URL to a fake address (https://date.nager.invalid/api/v3/PublicHolidays).
- Status code: 502
- What the app showed: "The holiday service is down right now, so holidays can't be shown. Your schedules aren't affected." with a Try Again button.

## Test 3: Slow (timeout)
- How I forced it: changed the API URL to https://httpbin.org/delay/10, which waits 10 seconds before answering.
- Status code: 504
- Time: the first request stopped at 5.02 seconds, so the 5-second timeout worked. A second duplicate request took about 10 seconds because it waited for the first one to finish.
- What the app showed: "The holiday service took more than 5 seconds to answer, so holidays can't be shown right now. Try again in a minute."

## Test 4: Unexpected data
- How I forced it: changed the API URL to https://httpbin.org/html, which sends back a web page instead of holiday data.
- Status code: 502
- What the app showed: "The holiday service sent back something unexpected, so holidays can't be shown right now."

After testing, I put the real API URL back and confirmed the holidays showed again with status 200.

## Why doesn't the browser call the external API directly?
In the Network tab, every request went to localhost (my own /api/holidays route), never to nager.at. My server calls the outside API and only passes back the date and name of each holiday. That way my server controls the timeout and the error messages, the rest of the app is protected when the outside service breaks, and if the API ever needed a secret key, it would stay on the server instead of being visible in the browser.