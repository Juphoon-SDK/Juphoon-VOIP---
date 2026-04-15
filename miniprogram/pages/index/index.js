// index.js
import { config } from '../../data/index'
import { getSnTicket, authorize, getDeviceVoIPList } from '../../api/index'
import { isWmpf } from '../../const'
Page({
  data: {
    isWmpf: isWmpf,
    name: '',
    sn: config.sn,
    voipDevices: [],
  },
  onLoad() {
    if (!isWmpf) {
      this.getVoipDevices()
    }
  },
  async getVoipDevices() {
    const { list } = await getDeviceVoIPList()
    console.log(`getDeviceVoIPList: `, list)
    if (typeof list === 'object') {
      this.setData({ voipDevices: list })
    }
  },
  async authorizeIot() {
    const { name, sn, voipDevices } = this.data
    if (!name || name.length === 0 || !sn || sn.length === 0) {
      wx.showToast({ title: '请输入授权人名称和设备 sn', icon: 'none' })
      return
    }
    const { modelId } = config
    const { snTicket } = await getSnTicket({ sn, modelId })
    console.log(snTicket, sn)
    wx.requestDeviceVoIP({
      sn,
      snTicket,
      modelId,
      deviceName: name,
      async success(res) {
        console.log(`requestDeviceVoIP`, res)
        await authorize({ sn, name })
        wx.showToast({
          title: '授权成功',
          icon: 'none',
        })
        const key = `voipDevices[${voipDevices.length}]`
        this.setData({
          [key]: { sn, modelId, status: 1 },
        })
      },
      fail(err) {
        console.error(`requestDeviceVoIP fail`, err)
        wx.showToast({
          title: '授权失败, 请前往设置页开启',
          icon: 'none',
        })
      },
    })
  },
  gotoCallPage() {
    wx.redirectTo({
      url: '../contactList/contactList',
    })
  },
})
