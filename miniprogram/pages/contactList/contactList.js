import {
  config
} from '../../data/index'
import {
  getContactList,
  getDeviceVoIPList,
  getUser
} from '../../api/index'
import {
  CameraStatus,
  AuthorizeStatus,
  CallPagePlugin,
  isWmpf,
} from '../../const.js'
import {
  AsyncValue
} from '../../utils'

const wmpfVoip = requirePlugin('wmpf-voip').default
const envVersion = wx.getAccountInfoSync().miniProgram.envVersion


const getEnvVersionForVoip = (function () {
  const _map = {
    develop: 'developer',
    trial: 'trial',
    release: 'formal',
  }
  return () => {
    return _map[envVersion]
  }
})()

Page({
  data: {
    sn: config.sn,
    isShowPopUp: false,
    contactList: [],
    isWmpf,
    envVersion,
    callId: "",
    appKey: config.appKey
  },
  onLoad(options) {
    this._caller = new AsyncValue()
    console.info(`onLoad`, options)
    this.getSelf(options)
    this.getContactList()
  },
  async getSelf(options = {}) {
    if (!this._caller.isPending()) {
      return
    }
    if (isWmpf) {
      const {
        sn
      } = options
      if (sn) {
        config.sn = sn
        this.setData({
          sn
        })
      }
      this._caller.set({
        id: config.sn,
        name: config.sn
      })
    } else {
      try {
        const resp = await getUser()
        console.log(`getUser`, resp)
        this._caller.set({
          id: resp.openid,
          name: resp.name
        })
      } catch (error) {
        console.error(`getself error`, error)
      }
    }
  },
  async getContactList() {
    wx.showLoading()
    try {
      let contactList = []
      const raw_contactList = await getContactList({
        sn: isWmpf ? config.sn : null,
      })
      console.log(`raw_contactList`, raw_contactList)
      if (!isWmpf) {
        // 微信呼叫设备
        const {
          list
        } = await getDeviceVoIPList()
        contactList = raw_contactList.map(({
          sn,
          pushToken
        }) => {
          let canCall = true
          if (typeof list === 'object') {
            const canCallList = list
              .filter((item) => item.status === AuthorizeStatus.ACCEPT)
              .map((item) => item.sn)
            canCall = canCallList.includes(sn)
          }
          return {
            id: sn,
            name: sn,
            canCall,
            ticket: pushToken,
          }
        })
      } else {
        // 设备呼叫微信
        const raw_contactList = await getContactList({
          sn: config.sn
        })
        console.log(`raw_contactList: 业务方存储`, raw_contactList)
        if (raw_contactList.length > 0) {
          const canCallList = (
              await wmpfVoip.getIotBindContactList({
                sn: config.sn,
                model_id: config.modelId,
                openid_list: raw_contactList.map((item) => item.openid),
              })
            ).contact_list
            .filter((item) => item.status === AuthorizeStatus.ACCEPT)
            .map((item) => item.openid)
          console.log(`canCallList: 微信授权存储`, canCallList)
          contactList = raw_contactList.map((item) => {
            const canCall = canCallList.includes(item.openid)
            return {
              id: item.openid,
              name: item.name,
              canCall,
              ticket: ''
            }
          })
        }
      }
      console.log(`getContactList: `, contactList)
      this.setData({
        contactList
      })
    } catch (error) {
      console.error(`getContactList error: `, error)
    }
    wx.hideLoading()
  },

  async call(e) {
    const {
      type: roomtype,
      idx
    } = e.currentTarget.dataset
    const target = this.data.contactList[idx]
    try {
      if (!target.canCall) {
        wx.showToast({
          title: '用户未授权或设备不在线',
          icon: 'none',
        })
        throw Error('target can not call')
      }
      const _caller = await this._caller.get()

      const generateCallId = () => {
        return (
          Math.random().toString(36).substring(2, 15) +
          Math.random().toString(36).substring(2, 15)
        )
      }
      const resp = await wmpfVoip.callDevice({
        roomType: roomtype,
        modelId: config.modelId,
        sn: target.id,
        payload: JSON.stringify({
          fromMiniApp: true,
          juphoon: {
            appKey: config.appKey,
            callId: this.data.callId,
          },
          wechat: {
            appId: config.appId,
            modelId: config.modelId,
            deviceId: target.id,
            landscape: false,
            subscribeVideoLength: 320,
            subscribeVideoRotation: 1,
            subscribeVideoRatio: 1,
          },
        }),
        encodeVideoRotation: 1,
        encodeVideoLength: 320,
        encodeVideoRatio: 1,
        isCloud: true,
      })
      if (resp.error) {
        console.error(`callDevice`, resp)
        wx.showToast({
          title: '拨打失败',
          icon: 'none'
        })
        return
      }
      wx.redirectTo({
        url: CallPagePlugin + '?isFromMiniApp=true'
      })
    } catch (error) {
      console.error(`call error`, error)
    }
  },
  gotoAuth() {
    wx.navigateTo({
      url: '../index/index',
    })
  },
})