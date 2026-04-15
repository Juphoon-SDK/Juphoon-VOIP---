// app.js
import {
  isWmpf
} from './const'
import {
  updatePushToken
} from './api/index'
import {
  config
} from './data/index'
const wmpfVoip = requirePlugin('wmpf-voip').default

wmpfVoip.onVoipEvent((event) => {
  console.log(`onVoipEvent`, event)
  if (event.eventName === 'callPageOnShow') {
    const query = wmpfVoip.getPluginOnloadOptions()
    if (query.isFromMiniapp) {
      wmpfVoip.setUIConfig({
        listenerUI: {
          aspectRatio: wx.getWindowInfo().screenHeight / wx.getWindowInfo().screenWidth,
          objectFit: 'contain',
          cameraRotation: 270
        },
        callerUI: {
          cameraRotation: 0,
        },
        handsFree: false,
      })
    } else {
      wmpfVoip.setUIConfig({
        callerUI: {
          aspectRatio: wx.getWindowInfo().screenHeight / wx.getWindowInfo().screenWidth,
          objectFit: 'contain',
          cameraRotation: 270
        },
        listenerUI: {
          cameraRotation: 0
        },
        handsFree: false,
      })
    }
  }
})

wmpfVoip.setVoipEndPagePath({
  url: '/pages/contactList/contactList',
  key: 'Call',
})

App({
  onLaunch() {
    if (wx.cloud) {
      wx.cloud.init()
      if (isWmpf) {
        setTimeout(() => {
          wmpf.getWmpfPushToken({
            success: (resp) => {
              console.log(`getWmpfPushToken`, resp)
              updatePushToken({
                sn: config.sn,
                pushToken: resp.token
              })
            },
            fail: (err) => {
              console.error(`getWmpfPushToken`, err)
            },
          })
        }, 1000)
      }
    }
  },
})