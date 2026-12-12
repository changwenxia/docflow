import {useState} from 'react';
import {HomePanel} from '../components/HomePanel'

export function Home() {
    return (
        <div style={{ padding: 20, maxWidth: 360, margin: '80px auto' }}>
            <h2>home</h2>
            <HomePanel/>
        </div>
    )
}