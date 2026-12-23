// api/_utils/planWakes/__fixtures__/replayV1Digests.js
//
// VERSION 1'S DECISIONS, FOR THE DARK TEST (the price-move wake, the founder's ruling 7 of 22 Dec 2026 and the go of 23 Dec).
// One digest for each night of the replay's three walks (replay.test.js: the 32 nights, the quarter of 63, the half year
// of 126): the first 16 hex characters of the SHA-256 of that night's whole decision and of its second run
// (`JSON.stringify({ result, rerun })`), with the rule version's text replaced by "plan-wake/N".
//
// Made ONCE, on main 6ccb7a14e, by the rules as task 3.1 left them (rule version plan-wake/1), before a line of rule
// plan-wake/2 was written. NEVER REGENERATE THEM from later rules: they are what "decides exactly as version 1" means.
// A digest that no longer matches is a decision that changed with the moves switch off.

export const REPLAY_V1_DIGESTS = Object.freeze({
  main: Object.freeze([
    'fd27eab411980eab', 'f1f8a476515a92e4', '4e59f3c29e32ec0d', '4cc4192bdb276eca', 'c6bd9905fda48d53', 'c1d5c00acad7131b',
    '21204478c41fa276', '1f4e1a09b7b2dc84', 'aae8824bf20e855d', 'cc897a292a6c9034', '32fa112ebcdf6936', '7bd244d7a7d03526',
    '3c210a02c63feaad', 'a466d1e6633ff704', 'ac7148c335f4840f', '8787bcb84bb41726', '6ebd5688d339767f', 'ac7b00022aca5d0d',
    'e172beb5914e1b19', 'a84718c665d82499', '4c503a5a9c3da281', 'df86adf2ca21e85f', '7d42c0fa6393529a', '60ce5d4cf042dd39',
    '7c775f8f32498a6b', 'f322a60696d8e956', 'db0c6200fcaf520a', '0de67d3e4d089eb0', 'ca15d39e8b9a94ed', '7b5d0a35818cd1eb',
    'cfdd9cfd5920a99d', '9df9d9c3b1e9b699',
  ]),
  quarter: Object.freeze([
    '77f4c94c7b927a6c', '867ae1da33759d48', 'a24977246cc6a08e', '8cad33c66aca08ae', 'b47d84985040f2c6', '8113bee9cab0ca3e',
    '6d7327e113cae085', '3b77259e6e03da18', 'a5afe610d285442c', 'cd8c73b711e0f577', '499fa4e627ac377e', '063daba7e7ed944c',
    'fda2e5607b01e375', 'e39d0f7f6d7c91a6', 'b08dcb62f1e8fae7', '2296b51c2d328d81', '1f5f0f80622a5502', '7ffed35d6c7f232d',
    '21079f153aa5a22d', '39c5b0ae988d8ec5', 'c13d9e7d0fdff888', '97895415e5b540fb', 'a8afe62a472aba19', 'af5a964b49afcff5',
    '303bba4814f0ba99', '888f847d84748725', '4e8b0fddd70ae35b', '78e9c03af8aa7524', '0658325f709a9f35', 'fc4566fa3357d20a',
    'ea408db328d84afe', '893e965c13db3c16', '184c418144fe2740', '815584a8253eaa7b', 'b06af080989c8ac3', '76f7559239914e6e',
    'e3e6f758aba625c5', '54e0500bbf69891e', '370746804fa7b14d', 'be3ff00ab8118067', '7f124fa80996b5d0', '87c6054094ba8d20',
    'c8172f4a8dcf4a77', '96607299f4548df7', '44d187989171e3c7', 'd5ca954d0698b5d6', 'd282cfc224f034d9', '1e5e0b6aa0a0c5db',
    '150006d49fa5810b', 'af2654d50ae926be', '08db84c30ef5af45', '88f442cd95f77e69', '2ebcd18a4bd85a67', '815d241f6f298623',
    '45775cc7d946d218', '2ad4323898ed0b5a', '64c04cdd744054dc', 'cefaf836aa4b9a20', 'e43ad033b8ffd995', '05ed5dcded6a1ab5',
    '044aba3fb19725e9', 'b7664dfb74de0ec6', 'ec6c8b52c6f111d0',
  ]),
  half: Object.freeze([
    '77f4c94c7b927a6c', '867ae1da33759d48', 'a24977246cc6a08e', '8cad33c66aca08ae', 'b47d84985040f2c6', '8113bee9cab0ca3e',
    '6d7327e113cae085', '3b77259e6e03da18', 'a5afe610d285442c', 'cd8c73b711e0f577', '499fa4e627ac377e', '063daba7e7ed944c',
    'fda2e5607b01e375', 'e39d0f7f6d7c91a6', 'b08dcb62f1e8fae7', '2296b51c2d328d81', '1f5f0f80622a5502', '7ffed35d6c7f232d',
    '21079f153aa5a22d', '39c5b0ae988d8ec5', 'c13d9e7d0fdff888', '97895415e5b540fb', 'a8afe62a472aba19', 'af5a964b49afcff5',
    '303bba4814f0ba99', '888f847d84748725', '4e8b0fddd70ae35b', '78e9c03af8aa7524', '0658325f709a9f35', 'fc4566fa3357d20a',
    'ea408db328d84afe', '893e965c13db3c16', '184c418144fe2740', '815584a8253eaa7b', 'b06af080989c8ac3', '76f7559239914e6e',
    'e3e6f758aba625c5', '54e0500bbf69891e', '370746804fa7b14d', 'be3ff00ab8118067', '7f124fa80996b5d0', '87c6054094ba8d20',
    'c8172f4a8dcf4a77', '96607299f4548df7', '44d187989171e3c7', 'd5ca954d0698b5d6', 'd282cfc224f034d9', '1e5e0b6aa0a0c5db',
    '150006d49fa5810b', 'af2654d50ae926be', '08db84c30ef5af45', '88f442cd95f77e69', '2ebcd18a4bd85a67', '815d241f6f298623',
    '45775cc7d946d218', '2ad4323898ed0b5a', '64c04cdd744054dc', 'cefaf836aa4b9a20', 'e43ad033b8ffd995', '05ed5dcded6a1ab5',
    '044aba3fb19725e9', 'b7664dfb74de0ec6', 'ec6c8b52c6f111d0', 'a88cbecb6276c353', '4ae88bdc9d3f794c', '0c96709ed13f5f96',
    'c8f86c3ccfa2a094', 'decdb57eedc70641', '6478f636602b9a8e', 'c4e8598a08c62ed2', '3c1b71ec91e2325d', 'b5683eeeec39ce4c',
    'f4e4f167c7f48a1a', '2179312ebf491148', '905107f324a62cb1', 'edc457a2fa5196d5', 'c10076fb379308e2', '2c8472f9d8acfba0',
    '98f99939092da676', '58e38535e8ca5100', 'fcd6ef2adc5babc2', '1ab69aea3b63d1da', 'c406fdf2a8f601e0', 'e01062fb029e2f56',
    '8ae950123aceecc8', '610bedeabb56d2d9', 'fc4e459fca5bf99f', '29d12999525d6589', 'fb9e1a908e073c1b', '6d3e87d940ace527',
    'cbf91888cb41f9ed', 'd974196ffcd6315f', '3404059caa9d73b7', 'baf3aaf9b1777ab9', '0982d62eb4b2eb5f', 'bfbac00818ce41b7',
    'b174a68d6f27201e', '135e316d6b8059b0', 'a9c19b1a9a4b692c', 'be3f2023c6ac48ae', 'dbee6cab3e62a550', '53c86ee8db7242da',
    'cbdca596bc641214', '507f57793472b98c', 'ca398dd7c3c04bbf', '20cdd0330eaefe3f', '2ac5be338f9931c8', 'ecbe5d211588a954',
    '9e42ec6c3e6b24b1', '06d478f3cf152a91', '376e59edb23d6377', 'f4a67f478bb690a0', '4c74ae525db16b17', '9a450841f58a1af5',
    '8cd61bb7e4e61345', '31d321d95efd78a4', 'b760da1a1ddcc8f9', 'a09d1f293653bfc2', '79c8ed1f9a399301', 'be327564c69192c7',
    'aced931b1af560e5', 'af49ab53cd8bbe84', '1dc995f8d9269e57', '12cb1f9e7a43462e', 'e8383c75189fe493', 'fee3eff1cc0d0a89',
  ]),
});
