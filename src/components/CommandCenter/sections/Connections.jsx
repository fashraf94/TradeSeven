// src/components/CommandCenter/sections/Connections.jsx
//
// Connections, as the hub loads it when its tab is first opened (hub/loadConnections.js): the screens with the data. THIS IS THE ONE FILE THAT READS THE
// DATA; everything under it is handed the places.
// Until the real file is on main (src/data/connectionsMap.js, from the other branch) that is the sample, and hub/connectionsData.test.js has a row that
// stays red for it.

import React from 'react';
import { PLACES } from '../__fixtures__/connectionsSample';
import ConnectionsView from './ConnectionsView';

export default function Connections(props) {
  return <ConnectionsView {...props} places={PLACES} />;
}
