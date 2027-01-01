// src/components/CommandCenter/sections/Connections.jsx
//
// Connections, as the hub loads it when its tab is first opened (hub/loadConnections.js): the screens with the data. THIS IS THE ONE FILE THAT READS THE
// DATA; everything under it is handed the places. The data file is made by a script, and nobody edits it by hand: its own head says how. No other file
// that ships reads it, and none takes the sample the screens were built on (hub/connectionsData.test.js holds both).

import React from 'react';
import { PLACES } from '../../../data/connectionsMap';
import ConnectionsView from './ConnectionsView';

export default function Connections(props) {
  return <ConnectionsView {...props} places={PLACES} />;
}
