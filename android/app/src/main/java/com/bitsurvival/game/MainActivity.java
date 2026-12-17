package com.bitsurvival.game;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(BitAppPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
