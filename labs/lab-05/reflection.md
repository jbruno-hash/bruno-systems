1\. In plain words, what happens between clicking "Post" on the message wall and seeing the message appear?

The browser sends the input to the server, and the server stores it in a database. Once it was saved in the database, the server sent it back to the browser.

2\. Name one thing in your own app that runs in the browser but shouldn't be trusted there. Why?

In my app, the classes a student has taken are stored in the browser. A student could open DevTools and change those classes. That's a problem because the app will not recommend classes that a student still needs to take.

3\. What did the Amazon teardown suggest about how big systems are assembled?

Big systems are assembled using many domains from outside companies that all work together. In my example, Amazon had only about 25 requests, compared to 160 requests that went to other domains.

