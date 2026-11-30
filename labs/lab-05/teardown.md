# Lab 5 Teardown

|Question|My answer|
|-|-|
|Site and page|Amazon.com: homepage|
|How many requests did the page make?|187 requests made|
|How much data was transferred, and how long until it finished loading?|865 kB transferred, Finish: 2.7 min |
|How many requests went to other domains? Name three and guess what each does|About 160 requests went to other domains.<br />ads.samba.tv: runs ads<br />d3r0qwykulb30y.cloudfront.net: loads form a data center<br />dpm.demdex.net: adobe ad tracking|
|One Fetch/XHR request that returns JSON: URL, status code, what's in the response|URL: https://www.amazon.com/nav/ajax/hMenuDesktopFirstLayer?ajaxTemplate=hMenuDesktopFirstLayer\&pageType=AmazonStores\&hmDataAjaxHint=1\&isFreshRegion=false\&isFreshCustomer=false\&isPrimeMember=false\&isPrimeDay=false\&isBackup=false\&firstName=false\&navDeviceType=desktop\&hashCustomerAndSessionId=8ef1a4e54ab99f90b0e3df3fbfa2c995770723b0\&environmentVFI=PatchDeploymentService%2Fpatch-abcddd7e-a829-4b93-85ed-0ee7cf025a61-6551022787%40B6554749855-AL2023\_aarch64\&languageCode=en\_US\&customerCountryCode=US<br />Status code: 200<br />Response: The response is JSON with one "data" field that holds the HTML for Amazon's "All" hamburger menu, including its categories, Help \& Settings, and the "Hello, sign in" link|
|After doing an action on the page: which new request appeared, and was it GET or POST?|I typed into the search bar and the new request was a GET|
|Application tab: a few cookie and localStorage key names (no values)|Cookies: csm-hit, i18n-prefs, session-id, ubid-main. localStorage: CartProductBrandCollection, a-font-class, ProductCollection|
|Which work happens in the browser and which on the server?|Browser: showing the page, opening the menu, the search dropdown, storing cookies and localStorage<br />Server: sending the menu HTML, generating search suggestions, knowing your session, the ad and tracking companies<br />|

## What surprised me



I was surprised by how many requests went to other domains, I would have thought the majority would be in the same domain. I am also surprised at how fast it is able to receive all of this data.











