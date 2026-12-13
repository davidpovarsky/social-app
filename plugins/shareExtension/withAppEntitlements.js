const {withSharedAppGroup} = require('../sharedAppGroup')

const withAppEntitlements = config => {
  return withSharedAppGroup(config)
}

module.exports = {withAppEntitlements}
