import * as standard from './standard'
import * as tech_spec from './tech_spec'
import * as test_method from './test_method'
import * as adopt_log from './adopt_log'
import * as amendment from './amendment'
import * as committee from './committee'
import * as draft_round from './draft_round'
import * as vote_result from './vote_result'
import * as implementation from './implementation'
import * as transition from './transition'
import * as training_mat from './training_mat'
import * as certification from './certification'
import * as timeline from './timeline'
import * as cost_estimate from './cost_estimate'
import * as stkh_survey from './stkh_survey'
import * as trial_run from './trial_run'
import * as publish_note from './publish_note'
import * as supersede_log from './supersede_log'

const DOMAINS = {
  standard,
  tech_spec,
  test_method,
  adopt_log,
  amendment,
  committee,
  draft_round,
  vote_result,
  implementation,
  transition,
  training_mat,
  certification,
  timeline,
  cost_estimate,
  stkh_survey,
  trial_run,
  publish_note,
  supersede_log,
}

export function domainFor(key: string) {
  const domain = DOMAINS[key as keyof typeof DOMAINS]
  if (!domain) throw new Error(`没有登记名为 ${key} 的本地领域模块`)
  return domain
}
